import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { getDb } from './server/services/db.ts';
import {
  OrderValidationError,
  submitOrder,
  submitWhatsAppOrder,
  trackOrderBySerial,
} from './server/services/orderService.ts';
import { getPricingConfigStatus } from './server/services/pricingService.ts';
import {
  getProductDetails,
  getProductsCatalog,
  getShippingGovernorates,
  SafkaApiError,
  syncAllSafkaProducts,
  toPublicStorefrontProduct,
} from './server/services/safkaClient.ts';
import { processSafkaWebhook, verifyWebhookSecret } from './server/services/webhookService.ts';

const PORT = Number(process.env.PORT) || 3000;

// Simple in-memory sliding window rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({
        error: 'RATE_LIMITED',
        messageAr: 'تم إرسال طلبات كثيرة في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      });
    }
    bucket.count += 1;
    return next();
  };
}

function handleApiError(res: express.Response, err: unknown) {
  if (err instanceof SafkaApiError || err instanceof OrderValidationError) {
    return res.status(err.status).json({
      error: err.code,
      messageAr: err.userMessageAr,
      details: err instanceof OrderValidationError ? err.details : undefined,
    });
  }
  console.error('[SAFKA Server Error]', err instanceof Error ? err.message : 'Unknown error');
  return res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    messageAr: 'حدث خطأ غير متوقع في الخادم. يرجى المحاولة لاحقًا.',
  });
}

async function startServer() {
  // Initialize SQLite / D1-compatible database on startup
  getDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Health & public non-secret configuration status
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/config/status', (_req, res) => {
    res.json(getPricingConfigStatus());
  });

  // Products Catalog (automatically backed by full-store sync)
  app.get('/api/products', rateLimit(60, 60_000), async (req, res) => {
    try {
      const page = Number(req.query.page) || 1;
      const size = Number(req.query.size) || 20;
      const query = typeof req.query.query === 'string' ? req.query.query : '';
      const category = typeof req.query.category === 'string' ? req.query.category : 'all';
      const sort = typeof req.query.sort === 'string' ? req.query.sort : '';
      const availableOnly = req.query.availableOnly === 'true';
      const fresh = req.query.fresh === 'true';

      const data = await getProductsCatalog({
        page,
        size,
        query,
        category,
        sort,
        availableOnly,
        fresh,
      });
      res.json({
        ...data,
        items: data.items.map(toPublicStorefrontProduct),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Full Store Sync Endpoint (pulls all pages from linked Safka store)
  app.post('/api/products/sync', rateLimit(10, 60_000), async (_req, res) => {
    try {
      const synced = await syncAllSafkaProducts(true);
      const catalog = await getProductsCatalog({ page: 1, size: 1 });
      res.json({
        success: true,
        totalSynced: synced.items.length,
        categories: catalog.categories,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Product Details
  app.get('/api/products/:productId', rateLimit(80, 60_000), async (req, res) => {
    try {
      const bypassCache = req.query.fresh === 'true';
      const product = await getProductDetails(req.params.productId, { bypassCache });
      if (!product.is_active) {
        return res.status(404).json({
          error: 'PRODUCT_INACTIVE',
          messageAr: 'هذا المنتج غير متاح حاليًا.',
        });
      }
      res.json(toPublicStorefrontProduct(product));
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Shipping Governorates Price List
  app.get('/api/price-list', rateLimit(60, 60_000), async (req, res) => {
    try {
      const query = typeof req.query.query === 'string' ? req.query.query : '';
      const bypassCache = req.query.fresh === 'true';
      const governorates = await getShippingGovernorates({ query, bypassCache });
      res.json({ items: governorates });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Order Creation (WhatsApp Storefront Flow)
  app.post('/api/orders/whatsapp', rateLimit(15, 60_000), async (req, res) => {
    try {
      const confirmation = await submitWhatsAppOrder(req.body);
      res.status(201).json({ success: true, data: confirmation });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Order Creation (Safka API Direct)
  app.post('/api/orders', rateLimit(15, 60_000), async (req, res) => {
    try {
      const confirmation = await submitOrder(req.body);
      res.status(201).json({ success: true, data: confirmation });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Order Tracking (serial_number + optional phone verification for PII protection)
  app.get('/api/orders/track/:serialNumber', rateLimit(30, 60_000), (req, res) => {
    try {
      const phone = typeof req.query.phone === 'string' ? req.query.phone : undefined;
      const tracking = trackOrderBySerial(req.params.serialNumber, phone);
      if (!tracking) {
        return res.status(404).json({
          error: 'ORDER_NOT_FOUND',
          messageAr: 'لم يتم العثور على طلب بهذا الرقم. يرجى التأكد من رقم الطلب والمحاولة مرة أخرى.',
        });
      }
      res.json(tracking);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Safka Webhook Receiver
  app.post('/api/hooks/safka/:secret', rateLimit(120, 60_000), (req, res) => {
    try {
      if (!verifyWebhookSecret(req.params.secret)) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }
      const result = processSafkaWebhook((req.body || {}) as Record<string, unknown>);
      res.json(result);
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_WEBHOOK_PAYLOAD') {
        return res.status(400).json({ error: 'INVALID_WEBHOOK_PAYLOAD' });
      }
      console.error('[Webhook Error]', err instanceof Error ? err.message : 'Unknown error');
      return res.status(500).json({ error: 'WEBHOOK_PROCESSING_ERROR' });
    }
  });

  // Vite dev middleware or production static build
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAFKA server running on http://0.0.0.0:${PORT}`);
    if (process.env.SAFKA_API_KEY?.trim()) {
      syncAllSafkaProducts(false)
        .then((res) => {
          console.log(`SAFKA catalog ready (${res.items.length} active products, source=${res.source})`);
        })
        .catch((err) => {
          console.warn(
            'SAFKA initial catalog sync skipped:',
            err instanceof Error ? err.message : 'Unknown error'
          );
        });
    }
  });
}

startServer();
