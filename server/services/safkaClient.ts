import fs from 'node:fs';
import path from 'node:path';
import type {
  ProductsListResponse,
  SafkaCity,
  SafkaFaq,
  SafkaGovernorate,
  SafkaProduct,
  SafkaProperty,
} from '../../src/types/safka.ts';
import { cleanSafkaRichText } from '../../src/lib/textSanitizer.ts';
import { inferLocalCategory, LOCAL_CATEGORIES } from './categoryService.ts';
import { findCustomProductById, mergeCustomProducts } from './customProducts.ts';
import {
  getCachedFullCatalog,
  getCachedGovernorates,
  getCachedProduct,
  replaceCachedFullCatalog,
  setCachedGovernorates,
  setCachedProduct,
} from './db.ts';
import { parseSafkaNotePricing } from './pricingService.ts';

export class SafkaApiError extends Error {
  status: number;
  code: string;
  userMessageAr: string;

  constructor(status: number, code: string, message: string, userMessageAr: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.userMessageAr = userMessageAr;
  }
}

function getBaseUrl(): string {
  return (process.env.SAFKA_API_BASE_URL || 'https://api.safka-eg.com/api/v1/public').replace(/\/+$/, '');
}

function getApiKey(): string {
  const key = process.env.SAFKA_API_KEY?.trim();
  if (!key) {
    throw new SafkaApiError(
      503,
      'SAFKA_API_KEY_MISSING',
      'SAFKA_API_KEY is not configured in the server environment.',
      'مفتاح الربط مع منصة صفقة غير مُعد على الخادم. يرجى ضبط SAFKA_API_KEY في إعدادات البيئة.'
    );
  }
  return key;
}

async function safkaRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; timeoutMs?: number } = {}
): Promise<T> {
  const apiKey = getApiKey();
  const url = `${getBaseUrl()}${path}`;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? (options.method === 'POST' ? 15000 : 12000);
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        'api-safka-key': apiKey,
        'x-api-key': apiKey,
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const upstreamStatus = res.status;
      if (upstreamStatus === 401 || upstreamStatus === 403) {
        throw new SafkaApiError(
          502,
          'SAFKA_AUTH_FAILED',
          `Safka upstream auth error (${upstreamStatus})`,
          'تعذر التحقق من صلاحية الربط مع منصة صفقة حاليًا.'
        );
      }
      if (upstreamStatus === 404) {
        throw new SafkaApiError(
          404,
          'SAFKA_NOT_FOUND',
          'Requested resource not found in Safka API',
          'المنتج أو البيان المطلوب غير موجود لدى صفقة.'
        );
      }
      throw new SafkaApiError(
        502,
        'SAFKA_UPSTREAM_ERROR',
        `Safka API returned status ${upstreamStatus}`,
        'تعذر الاتصال بخدمة صفقة في الوقت الحالي. يرجى المحاولة بعد قليل.'
      );
    }

    return json as T;
  } catch (err) {
    if (err instanceof SafkaApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new SafkaApiError(
        504,
        'SAFKA_TIMEOUT',
        'Safka API request timed out',
        'انتهت مهلة الاتصال بمنصة صفقة. يرجى التحقق من الشبكة والمحاولة مرة أخرى.'
      );
    }
    throw new SafkaApiError(
      502,
      'SAFKA_NETWORK_ERROR',
      err instanceof Error ? err.message : 'Unknown Safka network error',
      'حدث خطأ في الاتصال بخادم صفقة. يرجى المحاولة مرة أخرى.'
    );
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

/**
 * Scores image URLs so clean studio/product photographs are chosen as catalog
 * thumbnails ahead of social-media promotional ad posters that contain baked text/CTAs.
 */
export function scoreCatalogImageUrl(url: string): number {
  const filename = url.split('/').pop()?.split('?')[0] || '';
  if (!filename) return -100;

  // Amazon / e-commerce studio white-background shots
  if (/\._(?:AC_)?S[LX]\d+_/i.test(filename)) return 100;
  // Clean supplier / factory goods photos
  if (/-goods\.(?:webp|jpe?g|png)$/i.test(filename)) return 90;
  if (/^\d+-H[a-zA-Z0-9]{18,}\./.test(filename)) return 85;
  // Numeric supplier photos (e.g. 1781523730670-1000380265.webp)
  if (/^\d+-\d{4,12}\.(?:webp|jpe?g|png)$/i.test(filename)) return 80;
  // Direct camera / WhatsApp product photography
  if (/IMG[-_]\d+/i.test(filename) || /WhatsAppImage/i.test(filename)) return 75;
  // Promotional Canva/poster filenames or Arabic ad banner filenames
  if (/Untitled design/i.test(filename) || /^f_image_.*[\u0600-\u06FF]/i.test(filename)) return -40;
  // UUID-named promotional social posters (e.g. 1795988514513-A45D7A9F-CD34-....webp)
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(filename)) return -60;

  return 30;
}

export function selectCleanProductImages(mainImage: string, rawImages: string[]): {
  primaryImage: string;
  orderedImages: string[];
} {
  const unique = Array.from(new Set([mainImage, ...rawImages].filter(Boolean)));
  if (unique.length <= 1) {
    return { primaryImage: unique[0] || '', orderedImages: unique };
  }

  // Sort clean product photos ahead of promotional posters while preserving relative order on ties
  const ordered = unique
    .map((url, idx) => ({ url, idx, score: scoreCatalogImageUrl(url) }))
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx))
    .map((entry) => entry.url);

  return {
    primaryImage: ordered[0] || mainImage || '',
    orderedImages: ordered,
  };
}

function normalizeProperty(raw: Record<string, unknown>, fallbackSalePrice: number): SafkaProperty {
  return {
    _id: String(raw._id || ''),
    key: String(raw.key || ''),
    value: String(raw.value || ''),
    sale_price: Number.isFinite(Number(raw.sale_price)) ? Number(raw.sale_price) : fallbackSalePrice,
    is_available: raw.is_available !== false,
  };
}

function normalizeFaq(raw: Record<string, unknown>): SafkaFaq | null {
  const question = cleanSafkaRichText(raw.question);
  const answer = cleanSafkaRichText(raw.answer);
  if (!question || !answer) return null;
  return {
    _id: raw._id ? String(raw._id) : undefined,
    question,
    answer,
  };
}

export function normalizeSafkaProduct(raw: Record<string, unknown>): SafkaProduct {
  const salePrice = Number.isFinite(Number(raw.sale_price)) ? Number(raw.sale_price) : 0;
  const note = typeof raw.note === 'string' ? raw.note : undefined;
  const name = cleanSafkaRichText(raw.name) || String(raw.name || '').trim();
  const description = cleanSafkaRichText(raw.description);
  const mainImage = sanitizeImageUrl(raw.image);
  const rawImages = Array.isArray(raw.images) ? raw.images.map(sanitizeImageUrl).filter(Boolean) : [];
  const { primaryImage, orderedImages } = selectCleanProductImages(mainImage, rawImages);
  const properties = Array.isArray(raw.properties)
    ? raw.properties
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => normalizeProperty(p, salePrice))
    : [];
  const faqs = Array.isArray(raw.faqs)
    ? raw.faqs
        .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
        .map(normalizeFaq)
        .filter((f): f is SafkaFaq => f !== null)
    : [];

  const isActive = raw.is_active !== false;
  const hasAvailableStock =
    isActive && (properties.length === 0 || properties.some((p) => p.is_available));

  return {
    _id: String(raw._id || ''),
    name,
    barcode: typeof raw.barcode === 'string' ? raw.barcode : undefined,
    sale_price: salePrice,
    description,
    image: primaryImage,
    images: orderedImages,
    note,
    properties,
    faqs,
    is_active: isActive,
    hasAvailableStock,
    pricing: parseSafkaNotePricing(salePrice, note),
    category: inferLocalCategory(name, description),
  };
}

/**
 * Strips wholesale supplier prices, raw marketer notes, and commissions before sending
 * product data to public storefront clients.
 */
export function toPublicStorefrontProduct(product: SafkaProduct): SafkaProduct {
  const publicPrice = product.pricing.suggestedPrice ?? 0;
  return {
    ...product,
    name: cleanSafkaRichText(product.name) || product.name,
    description: cleanSafkaRichText(product.description),
    faqs: product.faqs.map((faq) => ({
      ...faq,
      question: cleanSafkaRichText(faq.question) || faq.question,
      answer: cleanSafkaRichText(faq.answer) || faq.answer,
    })),
    sale_price: publicPrice,
    note: undefined,
    properties: product.properties.map((prop) => ({
      ...prop,
      sale_price: publicPrice,
    })),
    pricing: {
      supplierPrice: 0,
      suggestedPrice: product.pricing.suggestedPrice,
      commission: null,
      parseStatus: product.pricing.parseStatus,
      displayStatus: product.pricing.displayStatus,
      discountBadge: product.pricing.discountBadge,
      rawNote: null,
    },
  };
}

function normalizeArabicForSearch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

function extractCatalogPage(
  raw: Record<string, unknown>,
  fallbackPage: number,
  fallbackSize: number
): {
  rawItems: Record<string, unknown>[];
  totalItems: number;
  pages: number;
  currentPage: number;
  itemsPerPage: number;
} {
  const rawObj = raw && typeof raw === 'object' ? raw : {};
  const nestedData =
    'data' in rawObj && rawObj.data && typeof rawObj.data === 'object'
      ? (rawObj.data as Record<string, unknown>)
      : null;

  const rawList: unknown[] = Array.isArray(raw)
    ? raw
    : Array.isArray(rawObj.items)
      ? rawObj.items
      : Array.isArray(rawObj.data)
        ? rawObj.data
        : nestedData && Array.isArray(nestedData.items)
          ? nestedData.items
          : Array.isArray(rawObj.products)
            ? rawObj.products
            : [];

  const rawItems = rawList.filter((item): item is Record<string, unknown> =>
    Boolean(item && typeof item === 'object')
  );

  const metaSource = (nestedData && !Array.isArray(nestedData) ? nestedData : rawObj) as Record<
    string,
    unknown
  >;

  return {
    rawItems,
    totalItems: Number(metaSource.totalItems ?? rawObj.totalItems) || rawItems.length,
    pages: Number(metaSource.pages ?? rawObj.pages) || 1,
    currentPage: Number(metaSource.currentPage ?? rawObj.currentPage) || fallbackPage,
    itemsPerPage: Number(metaSource.itemsPerPage ?? rawObj.itemsPerPage) || fallbackSize,
  };
}

function loadSnapshotCatalog(): SafkaProduct[] | null {
  try {
    const filePath = path.resolve(process.cwd(), 'public', 'data', 'catalog.json');
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as { items?: SafkaProduct[] };
    if (Array.isArray(parsed.items) && parsed.items.length > 0) {
      return parsed.items;
    }
    return null;
  } catch {
    return null;
  }
}

function loadSnapshotGovernorates(): SafkaGovernorate[] | null {
  try {
    const filePath = path.resolve(process.cwd(), 'public', 'data', 'governorates.json');
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as { items?: SafkaGovernorate[] };
    if (Array.isArray(parsed.items) && parsed.items.length > 0) {
      return parsed.items.filter((g) => g.is_active);
    }
    return null;
  } catch {
    return null;
  }
}

let activeCatalogSync: Promise<{ items: SafkaProduct[]; source: 'live' | 'cache' }> | null = null;

/**
 * Pulls EVERY active product page from the linked Safka store and caches the full
 * catalog in SQLite so search, categories, sorting, and pagination cover the entire store.
 * Falls back cleanly to existing SQLite cache or the bundled public snapshot when
 * SAFKA_API_KEY is not configured (e.g. external GitHub clone/deploy) or upstream is unreachable.
 */
export async function syncAllSafkaProducts(
  force = false
): Promise<{ items: SafkaProduct[]; source: 'live' | 'cache' }> {
  if (!force) {
    const cached = getCachedFullCatalog<SafkaProduct>();
    if (cached && cached.items.length > 0) {
      return { items: mergeCustomProducts(cached.items), source: 'cache' };
    }
  }

  const hasApiKey = Boolean(process.env.SAFKA_API_KEY?.trim());
  if (!hasApiKey) {
    const staleCached = getCachedFullCatalog<SafkaProduct>({ allowExpired: true });
    if (staleCached && staleCached.items.length > 0) {
      return { items: mergeCustomProducts(staleCached.items), source: 'cache' };
    }
    const snapshot = loadSnapshotCatalog();
    if (snapshot && snapshot.length > 0) {
      return { items: mergeCustomProducts(snapshot), source: 'cache' };
    }
  }

  if (activeCatalogSync) {
    return activeCatalogSync;
  }

  activeCatalogSync = (async () => {
    try {
      const batchPageSize = 50;
      const firstRaw = await safkaRequest<Record<string, unknown>>(
        `/products?page=1&size=${batchPageSize}`,
        { timeoutMs: 15000 }
      );
      const firstPage = extractCatalogPage(firstRaw, 1, batchPageSize);
      const totalPages = Math.min(200, Math.max(1, firstPage.pages));

      const allRawRecords: Record<string, unknown>[] = [...firstPage.rawItems];

      if (totalPages > 1) {
        const remainingPages = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
        const concurrency = 4;
        for (let i = 0; i < remainingPages.length; i += concurrency) {
          const chunk = remainingPages.slice(i, i + concurrency);
          const pagesResults = await Promise.all(
            chunk.map((pageNum) =>
              safkaRequest<Record<string, unknown>>(
                `/products?page=${pageNum}&size=${batchPageSize}`,
                { timeoutMs: 15000 }
              ).then((res) => extractCatalogPage(res, pageNum, batchPageSize))
            )
          );
          for (const pageResult of pagesResults) {
            allRawRecords.push(...pageResult.rawItems);
          }
        }
      }

      const seenIds = new Set<string>();
      const normalizedProducts: SafkaProduct[] = [];

      for (const rawItem of allRawRecords) {
        const product = normalizeSafkaProduct(rawItem);
        if (!product._id || seenIds.has(product._id)) continue;
        seenIds.add(product._id);
        if (product.is_active && product.hasAvailableStock) {
          normalizedProducts.push(product);
        }
      }

      const mergedProducts = mergeCustomProducts(normalizedProducts);
      replaceCachedFullCatalog(mergedProducts, Math.max(firstPage.totalItems, mergedProducts.length));
      return { items: mergedProducts, source: 'live' as const };
    } catch (err) {
      const staleCached = getCachedFullCatalog<SafkaProduct>({ allowExpired: true });
      if (staleCached && staleCached.items.length > 0) {
        return { items: mergeCustomProducts(staleCached.items), source: 'cache' as const };
      }
      const snapshot = loadSnapshotCatalog();
      if (snapshot && snapshot.length > 0) {
        return { items: mergeCustomProducts(snapshot), source: 'cache' as const };
      }
      throw err;
    }
  })();

  try {
    return await activeCatalogSync;
  } finally {
    activeCatalogSync = null;
  }
}

export async function getProductsCatalog(params: {
  page?: number;
  size?: number;
  query?: string;
  category?: string;
  sort?: string;
  availableOnly?: boolean;
  fresh?: boolean;
}): Promise<ProductsListResponse> {
  const page = Math.max(1, Math.min(200, Number(params.page) || 1));
  const size = Math.max(1, Math.min(100, Number(params.size) || 20));
  const query = (params.query || '').trim();

  const synced = await syncAllSafkaProducts(Boolean(params.fresh));
  let filtered = synced.items;

  if (query) {
    const normalizedQuery = normalizeArabicForSearch(query);
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    filtered = filtered.filter((p) => {
      const haystack = normalizeArabicForSearch(
        `${p.name} ${p.description} ${p.barcode || ''} ${p.category.nameAr} ${p.category.nameEn}`
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }

  if (params.availableOnly) {
    filtered = filtered.filter((p) => p.hasAvailableStock);
  }

  // Category counts across all matching active products in the linked store
  const countsMap = new Map<string, number>();
  for (const item of filtered) {
    countsMap.set(item.category.slug, (countsMap.get(item.category.slug) || 0) + 1);
  }

  if (params.category && params.category !== 'all') {
    filtered = filtered.filter((p) => p.category.slug === params.category);
  }

  if (params.sort === 'price_asc') {
    filtered = [...filtered].sort((a, b) => {
      const pa = a.pricing.suggestedPrice ?? a.sale_price;
      const pb = b.pricing.suggestedPrice ?? b.sale_price;
      return pa - pb;
    });
  } else if (params.sort === 'price_desc') {
    filtered = [...filtered].sort((a, b) => {
      const pa = a.pricing.suggestedPrice ?? a.sale_price;
      const pb = b.pricing.suggestedPrice ?? b.sale_price;
      return pb - pa;
    });
  } else if (params.sort === 'commission_desc') {
    filtered = [...filtered].sort((a, b) => (b.pricing.commission ?? 0) - (a.pricing.commission ?? 0));
  }

  const totalItems = filtered.length;
  const pages = Math.max(1, Math.ceil(totalItems / size));
  const safePage = Math.min(page, pages);
  const start = (safePage - 1) * size;
  const pageItems = filtered.slice(start, start + size);

  const categories = LOCAL_CATEGORIES.map((c) => ({
    ...c,
    count: countsMap.get(c.slug) || 0,
  }));

  return {
    totalItems,
    pages,
    currentPage: safePage,
    itemsPerPage: size,
    items: pageItems,
    categories,
    source: synced.source,
  };
}

function extractSingleProductRecord(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  if (Array.isArray(raw)) {
    const first = raw[0];
    return first && typeof first === 'object' ? (first as Record<string, unknown>) : null;
  }
  const obj = raw as Record<string, unknown>;
  if ('_id' in obj && obj._id) return obj;
  if ('product' in obj && obj.product && typeof obj.product === 'object') {
    return extractSingleProductRecord(obj.product);
  }
  if ('item' in obj && obj.item && typeof obj.item === 'object') {
    return extractSingleProductRecord(obj.item);
  }
  if ('data' in obj && obj.data) {
    return extractSingleProductRecord(obj.data);
  }
  return null;
}

function findFallbackProduct(productId: string): SafkaProduct | null {
  const custom = findCustomProductById(productId);
  if (custom) return custom;
  const stale = getCachedProduct(productId, { allowExpired: true }) as SafkaProduct | null;
  if (stale && stale._id === productId) {
    return stale;
  }
  const snapshot = loadSnapshotCatalog();
  if (snapshot) {
    const match = snapshot.find((p) => p._id === productId);
    if (match) return match;
  }
  return null;
}

export async function getProductDetails(
  productId: string,
  options: { bypassCache?: boolean } = {}
): Promise<SafkaProduct> {
  const cleanId = productId.trim();
  if (!cleanId || !/^[a-zA-Z0-9_-]{4,64}$/.test(cleanId)) {
    throw new SafkaApiError(400, 'INVALID_PRODUCT_ID', 'Invalid product ID', 'معرّف المنتج غير صالح.');
  }

  const customProduct = findCustomProductById(cleanId);
  if (customProduct) {
    return customProduct;
  }

  if (!options.bypassCache) {
    const cached = getCachedProduct(cleanId) as SafkaProduct | null;
    if (cached && cached._id === cleanId) {
      return cached;
    }
  }

  if (!process.env.SAFKA_API_KEY?.trim()) {
    const fallback = findFallbackProduct(cleanId);
    if (fallback) return fallback;
  }

  let raw: unknown = null;
  let candidate: Record<string, unknown> | null = null;

  try {
    try {
      raw = await safkaRequest<Record<string, unknown>>(`/product/${encodeURIComponent(cleanId)}`);
      candidate = extractSingleProductRecord(raw);
    } catch (err) {
      if (!(err instanceof SafkaApiError && err.code === 'SAFKA_NOT_FOUND')) {
        throw err;
      }
    }

    if (!candidate) {
      try {
        raw = await safkaRequest<Record<string, unknown>>(`/products/${encodeURIComponent(cleanId)}`);
        candidate = extractSingleProductRecord(raw);
      } catch (err) {
        if (!(err instanceof SafkaApiError && err.code === 'SAFKA_NOT_FOUND')) {
          throw err;
        }
      }
    }
  } catch (err) {
    const fallback = findFallbackProduct(cleanId);
    if (fallback) return fallback;
    throw err;
  }

  if (!candidate) {
    const fallback = findFallbackProduct(cleanId);
    if (fallback) return fallback;
    throw new SafkaApiError(404, 'PRODUCT_NOT_FOUND', 'Product missing _id', 'المنتج غير متوفر.');
  }

  const product = normalizeSafkaProduct(candidate);
  if (!product._id) {
    throw new SafkaApiError(404, 'PRODUCT_NOT_FOUND', 'Product missing _id', 'المنتج غير متوفر.');
  }
  setCachedProduct(product._id, product);
  return product;
}

function normalizeCity(raw: unknown): SafkaCity | null {
  if (typeof raw === 'string' && raw.trim()) {
    return { id: raw.trim(), name: raw.trim(), nameAr: raw.trim() };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const id = String(obj._id || obj.id || obj.cityId || obj.name || '');
    const name = String(obj.name || obj.cityName || obj.nameEn || id);
    const nameAr = String(obj.nameAr || obj.cityNameAr || obj.name_ar || name);
    if (!id && !name) return null;
    return { id: id || name, name, nameAr };
  }
  return null;
}

function filterGovernoratesByQuery(
  list: SafkaGovernorate[],
  query?: string
): SafkaGovernorate[] {
  const cleanQuery = normalizeArabicForSearch(query || '');
  if (!cleanQuery) return list;
  return list.filter((g) => {
    const haystack = normalizeArabicForSearch(
      `${g.governorateNameAr} ${g.governorateName} ${g.governorate}`
    );
    return haystack.includes(cleanQuery);
  });
}

export async function getShippingGovernorates(
  options: { bypassCache?: boolean; query?: string } = {}
): Promise<SafkaGovernorate[]> {
  if (!options.bypassCache && !options.query) {
    const cached = getCachedGovernorates();
    if (cached && cached.length > 0) {
      return cached.filter((g) => g.is_active);
    }
  }

  if (!process.env.SAFKA_API_KEY?.trim()) {
    const stale = getCachedGovernorates(undefined, { allowExpired: true });
    if (stale && stale.length > 0) {
      return filterGovernoratesByQuery(
        stale.filter((g) => g.is_active),
        options.query
      );
    }
    const snap = loadSnapshotGovernorates();
    if (snap && snap.length > 0) {
      return filterGovernoratesByQuery(snap, options.query);
    }
  }

  const search = new URLSearchParams({
    page: '1',
    size: '100',
    query: (options.query || '').trim(),
  });

  try {
    const raw = await safkaRequest<Record<string, unknown>>(`/price-list?${search.toString()}`);
    const payload = (raw && typeof raw === 'object' && 'data' in raw && raw.data && typeof raw.data === 'object'
      ? raw.data
      : raw) as Record<string, unknown>;

    const rawItems = Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];

    const governorates: SafkaGovernorate[] = rawItems
      .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
      .map((g) => {
        const citiesRaw = Array.isArray(g.cities) ? g.cities : [];
        const cities = citiesRaw.map(normalizeCity).filter((c): c is SafkaCity => c !== null);
        return {
          _id: String(g._id || ''),
          governorate: String(g.governorate || g.governorateName || ''),
          price: Number.isFinite(Number(g.price)) ? Number(g.price) : 0,
          is_active: g.is_active !== false,
          governorateName: String(g.governorateName || g.governorate || ''),
          governorateNameAr: String(g.governorateNameAr || g.governorateName || g.governorate || ''),
          cities,
        };
      })
      .filter((g) => g._id && g.is_active);

    if (!options.query && governorates.length > 0) {
      setCachedGovernorates(governorates);
    }

    return governorates;
  } catch (err) {
    const stale = getCachedGovernorates(undefined, { allowExpired: true });
    if (stale && stale.length > 0) {
      return filterGovernoratesByQuery(
        stale.filter((g) => g.is_active),
        options.query
      );
    }
    const snap = loadSnapshotGovernorates();
    if (snap && snap.length > 0) {
      return filterGovernoratesByQuery(snap, options.query);
    }
    throw err;
  }
}

export interface SafkaCreateOrderPayload {
  client_name: string;
  client_phone1: string;
  client_phone2?: string;
  client_address: string;
  shipping_governorate: string;
  city?: string;
  note?: string;
  commission: number;
  total: number;
  items: Array<{
    product: string;
    property: string;
    qty: number;
  }>;
}

export interface SafkaCreateOrderResult {
  success: boolean;
  data: {
    _id: string;
    status: string;
    serial_number: string;
    marketer?: string;
    holding_to?: string | null;
  };
}

export async function createSafkaOrder(
  payload: SafkaCreateOrderPayload
): Promise<SafkaCreateOrderResult> {
  // No blind retries on POST /orders to prevent duplicate order creation on timeout
  const res = await safkaRequest<Record<string, unknown>>('/orders', {
    method: 'POST',
    body: payload,
    timeoutMs: 15000,
  });

  const data = (res?.data && typeof res.data === 'object' ? res.data : res) as Record<string, unknown>;
  if (!data || !data._id) {
    throw new SafkaApiError(
      502,
      'SAFKA_INVALID_ORDER_RESPONSE',
      'Unexpected response from Safka order endpoint',
      'لم يتم استلام تأكيد صالح من منصة صفقة. يرجى التحقق قبل إعادة المحاولة.'
    );
  }

  return {
    success: res.success !== false,
    data: {
      _id: String(data._id),
      status: String(data.status || 'pending'),
      serial_number: String(data.serial_number || data._id),
      marketer: typeof data.marketer === 'string' ? data.marketer : undefined,
      holding_to: typeof data.holding_to === 'string' ? data.holding_to : null,
    },
  };
}
