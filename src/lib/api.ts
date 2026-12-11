import type {
  CreateOrderRequest,
  LocalCategory,
  OrderConfirmation,
  OrderTrackingResponse,
  PricingConfigStatus,
  ProductsListResponse,
  SafkaGovernorate,
  SafkaProduct,
} from '../types/safka';

export class ClientApiError extends Error {
  status: number;
  code: string;
  messageAr: string;
  details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    messageAr: string,
    details?: Record<string, unknown>
  ) {
    super(messageAr);
    this.status = status;
    this.code = code;
    this.messageAr = messageAr;
    this.details = details;
  }
}

interface StaticCatalogPayload {
  syncedAt: string;
  totalItems: number;
  categories: Array<LocalCategory & { count: number }>;
  items: SafkaProduct[];
}

interface StaticGovernoratesPayload {
  syncedAt: string;
  items: SafkaGovernorate[];
}

let cachedStaticCatalog: StaticCatalogPayload | null = null;
let cachedStaticGovernorates: SafkaGovernorate[] | null = null;

function getAssetBaseUrl(): string {
  const base = import.meta.env?.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function normalizeArabicText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

function shouldFallbackToStaticSnapshot(err: unknown): boolean {
  if (!(err instanceof ClientApiError)) return false;
  return (
    err.status === 0 ||
    err.status === 404 ||
    err.status === 405 ||
    err.status === 500 ||
    err.status === 502 ||
    err.status === 503 ||
    err.status === 504 ||
    err.code === 'NETWORK_ERROR' ||
    err.code === 'INVALID_JSON_RESPONSE' ||
    err.code === 'SAFKA_API_KEY_MISSING'
  );
}

async function loadStaticCatalog(): Promise<StaticCatalogPayload> {
  if (cachedStaticCatalog) return cachedStaticCatalog;
  const res = await fetch(`${getAssetBaseUrl()}data/catalog.json`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new ClientApiError(
      res.status,
      'CATALOG_SNAPSHOT_UNAVAILABLE',
      'تعذر تحميل قائمة المنتجات حاليًا.'
    );
  }
  const payload = (await res.json()) as StaticCatalogPayload;
  cachedStaticCatalog = payload;
  return payload;
}

async function loadStaticGovernorates(): Promise<SafkaGovernorate[]> {
  if (cachedStaticGovernorates) return cachedStaticGovernorates;
  const res = await fetch(`${getAssetBaseUrl()}data/governorates.json`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new ClientApiError(
      res.status,
      'GOVERNORATES_SNAPSHOT_UNAVAILABLE',
      'تعذر تحميل قائمة المحافظات حاليًا.'
    );
  }
  const payload = (await res.json()) as StaticGovernoratesPayload;
  cachedStaticGovernorates = Array.isArray(payload.items) ? payload.items : [];
  return cachedStaticGovernorates;
}

function queryStaticCatalog(
  snapshot: StaticCatalogPayload,
  params: {
    page?: number;
    size?: number;
    query?: string;
    category?: string;
    sort?: string;
    availableOnly?: boolean;
  }
): ProductsListResponse {
  const page = Math.max(1, Math.min(200, Number(params.page) || 1));
  const size = Math.max(1, Math.min(100, Number(params.size) || 20));
  const query = (params.query || '').trim();

  let filtered = snapshot.items || [];

  if (query) {
    const normalizedQuery = normalizeArabicText(query);
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    filtered = filtered.filter((p) => {
      const haystack = normalizeArabicText(
        `${p.name} ${p.description || ''} ${p.barcode || ''} ${p.category.nameAr} ${p.category.nameEn}`
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }

  if (params.availableOnly) {
    filtered = filtered.filter((p) => p.hasAvailableStock);
  }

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
  }

  const totalItems = filtered.length;
  const pages = Math.max(1, Math.ceil(totalItems / size));
  const safePage = Math.min(page, pages);
  const start = (safePage - 1) * size;
  const pageItems = filtered.slice(start, start + size);

  const categories = (snapshot.categories || []).map((c) => ({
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
    source: 'cache',
  };
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new ClientApiError(
      0,
      'NETWORK_ERROR',
      'تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.'
    );
  }

  const contentType = res.headers.get('content-type') || '';
  let data: Record<string, unknown> | null = null;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new ClientApiError(
      res.status,
      String(data?.error || 'API_ERROR'),
      String(
        data?.messageAr ||
          'حدث خطأ أثناء تحميل البيانات من الخادم. يرجى المحاولة مرة أخرى.'
      ),
      data?.details as Record<string, unknown> | undefined
    );
  }

  if (data === null || !contentType.includes('application/json')) {
    throw new ClientApiError(
      res.status,
      'INVALID_JSON_RESPONSE',
      'لم يستجب الخادم ببيانات JSON صالحة.'
    );
  }

  return data as T;
}

export function fetchConfigStatus(): Promise<PricingConfigStatus> {
  return requestJson<PricingConfigStatus>('/api/config/status');
}

export async function fetchProducts(params: {
  page?: number;
  size?: number;
  query?: string;
  category?: string;
  sort?: string;
  availableOnly?: boolean;
  fresh?: boolean;
}): Promise<ProductsListResponse> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.size) qs.set('size', String(params.size));
  if (params.query) qs.set('query', params.query);
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.sort) qs.set('sort', params.sort);
  if (params.availableOnly) qs.set('availableOnly', 'true');
  if (params.fresh) qs.set('fresh', 'true');

  try {
    return await requestJson<ProductsListResponse>(`/api/products?${qs.toString()}`);
  } catch (err) {
    if (shouldFallbackToStaticSnapshot(err)) {
      const snapshot = await loadStaticCatalog();
      return queryStaticCatalog(snapshot, params);
    }
    throw err;
  }
}

export async function syncProductsCatalogApi(): Promise<{
  success: boolean;
  totalSynced: number;
}> {
  try {
    return await requestJson<{ success: boolean; totalSynced: number }>('/api/products/sync', {
      method: 'POST',
    });
  } catch (err) {
    if (shouldFallbackToStaticSnapshot(err)) {
      const snapshot = await loadStaticCatalog();
      return { success: true, totalSynced: snapshot.items.length };
    }
    throw err;
  }
}

export async function fetchProductById(productId: string, fresh = false): Promise<SafkaProduct> {
  const qs = fresh ? '?fresh=true' : '';
  try {
    return await requestJson<SafkaProduct>(`/api/products/${encodeURIComponent(productId)}${qs}`);
  } catch (err) {
    if (shouldFallbackToStaticSnapshot(err)) {
      const snapshot = await loadStaticCatalog();
      const found = snapshot.items.find((p) => p._id === productId.trim());
      if (found) return found;
    }
    throw err;
  }
}

export async function fetchPriceList(query = '', fresh = false): Promise<SafkaGovernorate[]> {
  const qs = new URLSearchParams();
  if (query) qs.set('query', query);
  if (fresh) qs.set('fresh', 'true');
  try {
    const res = await requestJson<{ items: SafkaGovernorate[] }>(`/api/price-list?${qs.toString()}`);
    return res.items || [];
  } catch (err) {
    if (shouldFallbackToStaticSnapshot(err)) {
      const governorates = await loadStaticGovernorates();
      const cleanQuery = normalizeArabicText(query);
      if (!cleanQuery) return governorates;
      return governorates.filter((g) =>
        normalizeArabicText(`${g.governorateNameAr} ${g.governorateName} ${g.governorate}`).includes(
          cleanQuery
        )
      );
    }
    throw err;
  }
}

export async function submitOrderApi(payload: CreateOrderRequest): Promise<OrderConfirmation> {
  const res = await requestJson<{ success: boolean; data: OrderConfirmation }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

function buildStaticWhatsAppOrderConfirmation(
  payload: CreateOrderRequest,
  catalog: StaticCatalogPayload,
  governorates: SafkaGovernorate[]
): OrderConfirmation {
  const governorate = governorates.find((g) => g._id === payload.shipping_governorate);
  if (!governorate) {
    throw new ClientApiError(400, 'GOVERNORATE_UNAVAILABLE', 'يرجى اختيار المحافظة لحساب الشحن.');
  }

  const confirmedItems: OrderConfirmation['items'] = [];
  let subtotal = 0;

  for (const line of payload.items) {
    const product = catalog.items.find((p) => p._id === line.product);
    if (!product || !product.is_active) {
      throw new ClientApiError(409, 'PRODUCT_INACTIVE', 'أحد المنتجات المختارة غير متاح حاليًا.');
    }
    const prop = product.properties.find((p) => p._id === line.property);
    if (!prop || !prop.is_available) {
      throw new ClientApiError(409, 'PROPERTY_UNAVAILABLE', `المواصفة المختارة للمنتج "${product.name}" غير متوفرة.`);
    }
    const unitPrice = product.pricing.suggestedPrice;
    if (unitPrice === null) {
      throw new ClientApiError(409, 'SELLING_PRICE_UNAVAILABLE', `سعر البيع للمنتج "${product.name}" غير متاح حاليًا.`);
    }
    const qty = Math.max(1, Math.min(50, Math.round(Number(line.qty) || 1)));
    const lineTotal = Math.round(unitPrice * qty * 100) / 100;
    subtotal += lineTotal;
    confirmedItems.push({
      productId: product._id,
      propertyId: prop._id,
      productName: product.name,
      propertyLabel: prop.key ? `${prop.key}: ${prop.value}` : prop.value,
      unitPrice,
      quantity: qty,
      lineTotal,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const shippingCost = Math.round(Math.max(0, governorate.price) * 100) / 100;
  const total = Math.round((subtotal + shippingCost) * 100) / 100;
  const serialNumber = `SF-${Math.floor(100000 + Math.random() * 900000)}`;

  const message = [
    `طلب جديد من متجر الصفقة | SAFKA`,
    `رقم الطلب: ${serialNumber}`,
    ``,
    `بيانات العميل:`,
    `الاسم: ${payload.client_name.trim()}`,
    `الهاتف: ${payload.client_phone1.trim()}`,
    ...(payload.client_phone2?.trim() ? [`هاتف إضافي: ${payload.client_phone2.trim()}`] : []),
    `المحافظة: ${governorate.governorateNameAr}`,
    ...(payload.city?.trim() ? [`المدينة/المنطقة: ${payload.city.trim()}`] : []),
    `العنوان: ${payload.client_address.trim()}`,
    ...(payload.note?.trim() ? [`ملاحظات: ${payload.note.trim()}`] : []),
    ``,
    `المنتجات:`,
    ...confirmedItems.map(
      (i) => `- ${i.productName} (${i.propertyLabel}) × ${i.quantity} = ${i.lineTotal} ج.م`
    ),
    ``,
    `إجمالي المنتجات: ${subtotal} ج.م`,
    `تكلفة الشحن: ${shippingCost} ج.م`,
    `الإجمالي المطلوب (الدفع عند الاستلام): ${total} ج.م`,
  ].join('\n');

  const whatsappUrl = `https://wa.me/201007627721?text=${encodeURIComponent(message)}`;

  return {
    id: Date.now(),
    safkaOrderId: null,
    serialNumber,
    status: 'pending',
    statusAr: 'تم استلام الطلب',
    customerName: payload.client_name.trim(),
    governorateName: governorate.governorateNameAr,
    city: payload.city?.trim() || null,
    subtotal,
    shippingCost,
    commission: 0,
    total,
    items: confirmedItems,
    createdAt: new Date().toISOString(),
    whatsappUrl,
    whatsappMessage: message,
  };
}

export async function submitWhatsAppOrderApi(
  payload: CreateOrderRequest
): Promise<OrderConfirmation> {
  try {
    const res = await requestJson<{ success: boolean; data: OrderConfirmation }>(
      '/api/orders/whatsapp',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  } catch (err) {
    if (shouldFallbackToStaticSnapshot(err)) {
      const [catalog, governorates] = await Promise.all([
        loadStaticCatalog(),
        loadStaticGovernorates(),
      ]);
      return buildStaticWhatsAppOrderConfirmation(payload, catalog, governorates);
    }
    throw err;
  }
}

export function trackOrderApi(
  serialNumber: string,
  phone?: string
): Promise<OrderTrackingResponse> {
  const qs = phone ? `?phone=${encodeURIComponent(phone)}` : '';
  return requestJson<OrderTrackingResponse>(
    `/api/orders/track/${encodeURIComponent(serialNumber.trim())}${qs}`
  );
}
