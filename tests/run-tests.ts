import assert from 'node:assert/strict';
import test from 'node:test';
import { getDb } from '../server/services/db.ts';
import { validateOrderInput, trackOrderBySerial } from '../server/services/orderService.ts';
import {
  computeVerifiedOrderFinancials,
  parseSafkaNotePricing,
} from '../server/services/pricingService.ts';
import { processSafkaWebhook, verifyWebhookSecret } from '../server/services/webhookService.ts';

test('Pricing parser: extracts Arabic numerals and spacing variations accurately', () => {
  const parsed = parseSafkaNotePricing(180, 'سعر البيع المقترح ٢٨٠ عمولتك ١٠٠');
  assert.equal(parsed.supplierPrice, 180);
  assert.equal(parsed.suggestedPrice, 280);
  assert.equal(parsed.commission, 100);
  assert.equal(parsed.parseStatus, 'parsed_both');
  assert.equal(parsed.displayStatus, 'suggested_available');
});

test('Pricing parser: extracts English digits with colons, commas, and discount percentage', () => {
  const parsed = parseSafkaNotePricing(
    900,
    'السعر المقترح: 1,250 جنيه - العمولة: 200 جنيه - خصم 20%'
  );
  assert.equal(parsed.suggestedPrice, 1250);
  assert.equal(parsed.commission, 200);
  assert.equal(parsed.discountBadge, '-20%');
  assert.equal(parsed.parseStatus, 'parsed_both');

  const marketerSuggested = parseSafkaNotePricing(350, 'السعر المقترح للمسوق: 500');
  assert.equal(marketerSuggested.suggestedPrice, 500);
  assert.equal(marketerSuggested.commission, null);
  assert.equal(marketerSuggested.parseStatus, 'parsed_suggested_only');
  assert.equal(marketerSuggested.displayStatus, 'suggested_available');
});

test('Pricing parser: never invents suggestedPrice or commission when note is missing or unparseable', () => {
  const empty = parseSafkaNotePricing(250, '');
  assert.equal(empty.suggestedPrice, null);
  assert.equal(empty.commission, null);
  assert.equal(empty.displayStatus, 'suggested_unavailable');

  const commissionOnly = parseSafkaNotePricing(250, 'عمولتك 75');
  assert.equal(commissionOnly.suggestedPrice, null);
  assert.equal(commissionOnly.commission, 75);
  assert.equal(commissionOnly.parseStatus, 'parsed_commission_only');
  assert.equal(commissionOnly.displayStatus, 'suggested_unavailable');
});

test('Financial launch guard: blocks live orders until pricing rules are explicitly confirmed', () => {
  process.env.SAFKA_PRICING_RULES_CONFIRMED = 'false';
  process.env.SAFKA_ALLOW_LIVE_ORDERS = 'false';

  const blocked = computeVerifiedOrderFinancials({
    items: [
      {
        productId: 'p1',
        propertyId: 'prop1',
        quantity: 2,
        supplierPrice: 180,
        suggestedPrice: 280,
        commission: 100,
      },
    ],
    shippingCost: 60,
  });

  assert.equal(blocked.requiresConfirmationBlock, true);
  assert.equal(blocked.subtotal, 560);
  assert.equal(blocked.total, 620);
  assert.equal(blocked.commission, 200);

  process.env.SAFKA_PRICING_RULES_CONFIRMED = 'true';
  process.env.SAFKA_ALLOW_LIVE_ORDERS = 'true';

  const allowed = computeVerifiedOrderFinancials({
    items: [
      {
        productId: 'p1',
        propertyId: 'prop1',
        quantity: 2,
        supplierPrice: 180,
        suggestedPrice: 280,
        commission: 100,
      },
    ],
    shippingCost: 60,
  });

  assert.equal(allowed.requiresConfirmationBlock, false);
  assert.equal(allowed.total, 620);
});

test('Order input validation: validates Egyptian phones and required governorate ID', () => {
  assert.throws(
    () =>
      validateOrderInput({
        idempotencyKey: 'idem-12345678',
        client_name: 'أحمد محمود',
        client_phone1: '12345',
        client_address: 'شارع التحرير، الدقي، الجيزة',
        shipping_governorate: '64878fe6dc16090c1858e698',
        items: [{ product: 'p1', property: 'prop1', qty: 1 }],
      }),
    /Invalid Egyptian mobile phone/
  );

  const valid = validateOrderInput({
    idempotencyKey: 'idem-12345678',
    client_name: 'أحمد محمود',
    client_phone1: '٠١٠٩٠١١١١٥١',
    client_address: 'شارع التحرير، الدقي، الجيزة',
    shipping_governorate: '64878fe6dc16090c1858e698',
    items: [{ product: 'p1', property: 'prop1', qty: 2 }],
  });

  assert.equal(valid.client_phone1, '01090111151');
});

test('Webhook & Order Tracking: deduplicates events, stores rejection reason, and protects PII', () => {
  process.env.SAFKA_WEBHOOK_SECRET = 'test_secret_xyz';
  assert.equal(verifyWebhookSecret('test_secret_xyz'), true);
  assert.equal(verifyWebhookSecret('wrong_secret'), false);

  const db = getDb();
  const serial = `TEST-SF-${Date.now()}`;
  const safkaOrderId = `safka_${Date.now()}`;

  const ins = db
    .prepare(
      `INSERT INTO orders (
        safka_order_id, serial_number, customer_name, customer_phone, customer_address,
        governorate_id, governorate_name, subtotal, shipping_cost, commission, total, status, pricing_snapshot
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      safkaOrderId,
      serial,
      'سارة محمد',
      '01012345678',
      'مدينة نصر، القاهرة',
      'gov_1',
      'القاهرة',
      500,
      50,
      100,
      550,
      'pending',
      '{}'
    );

  const orderId = Number(ins.lastInsertRowid);
  db.prepare(
    `INSERT INTO order_items (
      order_id, product_id, property_id, product_name_snapshot, property_snapshot,
      unit_price, supplier_price_snapshot, suggested_price_snapshot, commission_snapshot, quantity, line_total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(orderId, 'p1', 'prop1', 'سماعة لاسلكية', 'اللون: أسود', 500, 400, 500, 100, 1, 500);

  const eventId = `evt_${Date.now()}`;
  const firstEvent = processSafkaWebhook({
    event: 'order.status.updated',
    event_id: eventId,
    data: {
      _id: safkaOrderId,
      serial_number: serial,
      status: 'declined1',
      rejection_reason: 'العميل لم يرد على الهاتف',
    },
  });
  assert.equal(firstEvent.orderFound, true);
  assert.equal(firstEvent.duplicate, false);

  // Duplicate event must be ignored
  const dupEvent = processSafkaWebhook({
    event: 'order.status.updated',
    event_id: eventId,
    data: {
      _id: safkaOrderId,
      serial_number: serial,
      status: 'declined1',
      rejection_reason: 'العميل لم يرد على الهاتف',
    },
  });
  assert.equal(dupEvent.duplicate, true);

  // Without phone verification: PII hidden
  const unverified = trackOrderBySerial(serial);
  assert.ok(unverified);
  assert.equal(unverified.verifiedCustomer, false);
  assert.equal(unverified.customerSummary, undefined);
  assert.equal(unverified.status, 'declined1');
  assert.equal(unverified.history[0]?.rejectionReason, 'العميل لم يرد على الهاتف');

  // With last 4 digits verification: PII unlocked
  const verified = trackOrderBySerial(serial, '5678');
  assert.ok(verified);
  assert.equal(verified.verifiedCustomer, true);
  assert.equal(verified.customerSummary?.customerName, 'سارة محمد');

  // Clean up test record
  db.prepare(`DELETE FROM orders WHERE id = ?`).run(orderId);
});

test('Public storefront sanitization & WhatsApp order formatting: hides supplier cost and targets 201007627721', async () => {
  const { normalizeSafkaProduct, toPublicStorefrontProduct } = await import(
    '../server/services/safkaClient.ts'
  );
  const { buildWhatsAppOrderMessage } = await import('../server/services/orderService.ts');

  const internalProduct = normalizeSafkaProduct({
    _id: 'prod_123',
    name: 'دفاية الجيب الذكية',
    sale_price: 360,
    note: 'سعر البيع المقترح 525 عمولتك 165',
    image: 'https://example.com/img.webp',
    images: ['https://example.com/img.webp'],
    properties: [{ _id: 'prop_1', key: 'مستوردة', value: '10', sale_price: 360, is_available: true }],
    is_active: true,
  });

  const publicProduct = toPublicStorefrontProduct(internalProduct);
  assert.equal(publicProduct.pricing.suggestedPrice, 525);
  assert.equal(publicProduct.pricing.supplierPrice, 0);
  assert.equal(publicProduct.pricing.commission, null);
  assert.equal(publicProduct.pricing.rawNote, null);
  assert.equal(publicProduct.note, undefined);
  assert.equal(publicProduct.sale_price, 525);
  assert.equal(publicProduct.properties[0]?.sale_price, 525);

  const wa = buildWhatsAppOrderMessage({
    serialNumber: 'SF-123456',
    customerName: 'كريم محمد',
    phone1: '01012345678',
    governorateName: 'القاهرة',
    city: 'مدينة نصر',
    address: 'شارع عباس العقاد',
    items: [
      {
        productName: 'دفاية الجيب الذكية',
        propertyLabel: 'مستوردة: 10',
        unitPrice: 525,
        quantity: 2,
        lineTotal: 1050,
      },
    ],
    subtotal: 1050,
    shippingCost: 60,
    total: 1110,
  });

  assert.ok(wa.whatsappUrl.startsWith('https://wa.me/201007627721?text='));
  assert.ok(wa.message.includes('SF-123456'));
  assert.ok(wa.message.includes('1110 ج.م'));
  assert.ok(!wa.message.includes('360'));
});

test('Full-store catalog sync: fetches all upstream pages, filters inactive items, and serves full category counts', async () => {
  const http = await import('node:http');
  const { clearCatalogCache } = await import('../server/services/db.ts');
  const { getProductsCatalog, syncAllSafkaProducts } = await import(
    '../server/services/safkaClient.ts'
  );

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const page = Number(reqUrl.searchParams.get('page')) || 1;
    res.setHeader('Content-Type', 'application/json');

    if (page === 1) {
      res.end(
        JSON.stringify({
          totalItems: 3,
          pages: 2,
          currentPage: 1,
          itemsPerPage: 2,
          data: [
            {
              _id: 'sync_p1',
              name: 'سماعة بلوتوث لاسلكية',
              sale_price: 200,
              note: 'سعر البيع المقترح 350 عمولتك 150',
              is_active: true,
              properties: [{ _id: 'pr1', key: 'لون', value: 'أسود', sale_price: 200, is_available: true }],
            },
            {
              _id: 'sync_inactive',
              name: 'منتج متوقف',
              sale_price: 100,
              note: 'سعر البيع المقترح 150',
              is_active: false,
              properties: [],
            },
          ],
        })
      );
      return;
    }

    res.end(
      JSON.stringify({
        totalItems: 3,
        pages: 2,
        currentPage: 2,
        itemsPerPage: 2,
        data: [
          {
            _id: 'sync_p2',
            name: 'خلاط مطبخ متعدد الاستخدام',
            sale_price: 400,
            note: 'سعر البيع المقترح 600 عمولتك 200',
            is_active: true,
            properties: [{ _id: 'pr2', key: 'سعة', value: '1.5 لتر', sale_price: 400, is_available: true }],
          },
        ],
      })
    );
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  const prevBase = process.env.SAFKA_API_BASE_URL;
  const prevKey = process.env.SAFKA_API_KEY;
  process.env.SAFKA_API_BASE_URL = `http://127.0.0.1:${port}`;
  process.env.SAFKA_API_KEY = 'test-key-sync';

  try {
    clearCatalogCache();
    const synced = await syncAllSafkaProducts(true);
    assert.equal(synced.source, 'live');
    assert.equal(synced.items.length, 2);

    const catalog = await getProductsCatalog({ page: 1, size: 10, query: 'سماعه' });
    assert.equal(catalog.totalItems, 1);
    assert.equal(catalog.items[0]?._id, 'sync_p1');

    const fullCatalog = await getProductsCatalog({ page: 1, size: 10 });
    assert.equal(fullCatalog.source, 'cache');
    assert.equal(fullCatalog.totalItems, 2);
    assert.equal(fullCatalog.categories.find((c) => c.slug === 'electronics')?.count, 1);
    assert.equal(fullCatalog.categories.find((c) => c.slug === 'home')?.count, 1);
  } finally {
    clearCatalogCache();
    if (prevBase === undefined) delete process.env.SAFKA_API_BASE_URL;
    else process.env.SAFKA_API_BASE_URL = prevBase;
    if (prevKey === undefined) delete process.env.SAFKA_API_KEY;
    else process.env.SAFKA_API_KEY = prevKey;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Product image selector: prioritizes clean studio photos ahead of UUID promotional ad posters', async () => {
  const { selectCleanProductImages, scoreCatalogImageUrl } = await import(
    '../server/services/safkaClient.ts'
  );

  const uuidPoster = 'https://cdn.safka-eg.com/1795988514513-A45D7A9F-CD34-4B12-9011-0987654321AB.webp';
  const studioPhoto = 'https://cdn.safka-eg.com/products/612345._AC_SL1500_.webp';
  const cameraPhoto = 'https://cdn.safka-eg.com/products/IMG_4021.webp';

  assert.ok(scoreCatalogImageUrl(studioPhoto) > scoreCatalogImageUrl(uuidPoster));
  assert.ok(scoreCatalogImageUrl(cameraPhoto) > scoreCatalogImageUrl(uuidPoster));

  const selected = selectCleanProductImages(uuidPoster, [uuidPoster, cameraPhoto, studioPhoto]);
  assert.equal(selected.primaryImage, studioPhoto);
  assert.equal(selected.orderedImages[selected.orderedImages.length - 1], uuidPoster);
});

test('Rich-text sanitizer: strips CMS HTML tags, empty Quill list spacers, and entities from descriptions & FAQs', async () => {
  const { cleanSafkaRichText, parseDescriptionBlocks } = await import(
    '../src/lib/textSanitizer.ts'
  );

  const rawHtml =
    '<strong>مشط إخفاء الشعر الأبيض</strong><br><h2><br></h2><div dir="rtl" style="text-align: right"><br><br></div><strong>المميزات</strong><br><strong>تغطية فورية للشيب &amp; الجذور.</strong><br><ul><li><br></li></ul><ul><li>سهل الاستخدام</li></ul>';

  const cleaned = cleanSafkaRichText(rawHtml);
  assert.equal(cleaned.includes('<'), false);
  assert.equal(cleaned.includes('>'), false);
  assert.equal(cleaned.includes('&amp;'), false);
  assert.ok(cleaned.includes('تغطية فورية للشيب & الجذور.'));
  assert.ok(cleaned.includes('• سهل الاستخدام'));

  const blocks = parseDescriptionBlocks(cleaned);
  assert.ok(blocks.some((b) => b.type === 'heading' && b.text === 'المميزات'));
  assert.ok(blocks.some((b) => b.type === 'bullet' && b.text === 'سهل الاستخدام'));

  const faqClean = cleanSafkaRichText('اسم التطبيق <br>Car Scanner<br>');
  assert.equal(faqClean, 'اسم التطبيق\nCar Scanner');
});

test('Homepage merchandising: prevents product duplication and hides empty category campaigns', async () => {
  const { buildHomepageMerchandising } = await import('../src/lib/merchandising.ts');
  const makeProduct = (id: string, slug: 'electronics' | 'home', discountBadge: string | null = null) => ({
    _id: id,
    name: `منتج ${id}`,
    sale_price: 300,
    description: 'وصف تفصيلي واضح للمنتج لاختبار العرض المميز',
    image: `https://example.com/${id}.webp`,
    images: [`https://example.com/${id}.webp`, `https://example.com/${id}-2.webp`],
    properties: [{ _id: `prop_${id}`, key: 'اللون', value: 'أسود', sale_price: 300, is_available: true }],
    faqs: [],
    is_active: true,
    hasAvailableStock: true,
    pricing: {
      supplierPrice: 0,
      suggestedPrice: 300,
      commission: null,
      parseStatus: 'parsed_suggested_only' as const,
      displayStatus: 'suggested_available' as const,
      discountBadge,
      rawNote: null,
    },
    category: {
      slug,
      nameAr: slug === 'electronics' ? 'إلكترونيات' : 'المنزل والمطبخ',
      nameEn: slug === 'electronics' ? 'Electronics' : 'Home & Kitchen',
      iconKey: slug,
    },
  });

  const products = [
    makeProduct('p1', 'electronics', null),
    makeProduct('p2', 'home', '-15%'),
    makeProduct('p3', 'electronics', null),
    makeProduct('p4', 'home', null),
  ];

  const categories = [
    { slug: 'electronics', nameAr: 'إلكترونيات', nameEn: 'Electronics', iconKey: 'electronics' as const, count: 2 },
    { slug: 'home', nameAr: 'المنزل والمطبخ', nameEn: 'Home & Kitchen', iconKey: 'home' as const, count: 2 },
    { slug: 'beauty', nameAr: 'الجمال والعناية', nameEn: 'Beauty & Care', iconKey: 'beauty' as const, count: 0 },
  ];

  const result = buildHomepageMerchandising(products, categories, 12);
  assert.equal(result.featuredDeal?._id, 'p2');
  assert.equal(result.discoveryProducts.some((p) => p._id === 'p2'), false);
  assert.equal(result.categoryCampaigns.some((c) => c.slug === 'beauty'), false);
  assert.equal(result.categoryCampaigns.length, 2);
});

test('Snapshot fallback: serves catalog and governorates when SAFKA_API_KEY is missing', async () => {
  const { clearCatalogCache } = await import('../server/services/db.ts');
  const { getProductDetails, getProductsCatalog, getShippingGovernorates } = await import(
    '../server/services/safkaClient.ts'
  );

  const prevKey = process.env.SAFKA_API_KEY;
  delete process.env.SAFKA_API_KEY;

  try {
    clearCatalogCache();
    const catalog = await getProductsCatalog({ page: 1, size: 10 });
    assert.equal(catalog.source, 'cache');
    assert.ok(catalog.totalItems > 0);
    assert.ok(catalog.items.length > 0);
    assert.equal(catalog.items[0]?.pricing.commission, null);
    assert.equal(catalog.items[0]?.pricing.supplierPrice, 0);

    const firstId = catalog.items[0]!._id;
    const single = await getProductDetails(firstId, { bypassCache: true });
    assert.equal(single._id, firstId);

    const govs = await getShippingGovernorates({ bypassCache: true });
    assert.ok(govs.length > 0);
  } finally {
    if (prevKey === undefined) delete process.env.SAFKA_API_KEY;
    else process.env.SAFKA_API_KEY = prevKey;
  }
});

test('Custom product: Winner Sky E10 is available in catalog and product details', async () => {
  const { getProductDetails, getProductsCatalog } = await import(
    '../server/services/safkaClient.ts'
  );
  const details = await getProductDetails('winner-sky-e10');
  assert.equal(details._id, 'winner-sky-e10');
  assert.equal(details.pricing.suggestedPrice, 24000);
  assert.equal(details.images.length, 9);

  const searchRes = await getProductsCatalog({ page: 1, size: 10, query: 'Sky E10' });
  assert.ok(searchRes.items.some((p) => p._id === 'winner-sky-e10'));
});

