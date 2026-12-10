import type {
  CreateOrderRequest,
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

  return data as T;
}

export function fetchConfigStatus(): Promise<PricingConfigStatus> {
  return requestJson<PricingConfigStatus>('/api/config/status');
}

export function fetchProducts(params: {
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
  return requestJson<ProductsListResponse>(`/api/products?${qs.toString()}`);
}

export function syncProductsCatalogApi(): Promise<{
  success: boolean;
  totalSynced: number;
}> {
  return requestJson<{ success: boolean; totalSynced: number }>('/api/products/sync', {
    method: 'POST',
  });
}

export function fetchProductById(productId: string, fresh = false): Promise<SafkaProduct> {
  const qs = fresh ? '?fresh=true' : '';
  return requestJson<SafkaProduct>(`/api/products/${encodeURIComponent(productId)}${qs}`);
}

export async function fetchPriceList(query = '', fresh = false): Promise<SafkaGovernorate[]> {
  const qs = new URLSearchParams();
  if (query) qs.set('query', query);
  if (fresh) qs.set('fresh', 'true');
  const res = await requestJson<{ items: SafkaGovernorate[] }>(`/api/price-list?${qs.toString()}`);
  return res.items || [];
}

export async function submitOrderApi(payload: CreateOrderRequest): Promise<OrderConfirmation> {
  const res = await requestJson<{ success: boolean; data: OrderConfirmation }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function submitWhatsAppOrderApi(
  payload: CreateOrderRequest
): Promise<OrderConfirmation> {
  const res = await requestJson<{ success: boolean; data: OrderConfirmation }>(
    '/api/orders/whatsapp',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.data;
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
