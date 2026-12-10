export type OrderStatusCode =
  | 'pending'
  | 'preparing'
  | 'printing'
  | 'shipped'
  | 'available'
  | 'collected'
  | 'skip'
  | 'holding'
  | 'ask_to_exchange'
  | 'returned_exchange'
  | 'ask_to_return'
  | 'returned1'
  | 'returned2'
  | 'declined1'
  | 'declined2';

export interface OrderStatusMeta {
  code: OrderStatusCode;
  labelAr: string;
  descriptionAr: string;
  tone: 'orange' | 'success' | 'danger' | 'neutral' | 'warning';
  stepIndex: number;
}

export const ORDER_STATUS_META: Record<OrderStatusCode, OrderStatusMeta> = {
  pending: {
    code: 'pending',
    labelAr: 'تم استلام الطلب',
    descriptionAr: 'طلبك قيد المراجعة والتأكيد الهاتفي من فريق صفقة.',
    tone: 'orange',
    stepIndex: 0,
  },
  preparing: {
    code: 'preparing',
    labelAr: 'جار التحضير',
    descriptionAr: 'تم تأكيد الطلب وجارٍ تجهيز المنتجات داخل المستودع.',
    tone: 'orange',
    stepIndex: 1,
  },
  printing: {
    code: 'printing',
    labelAr: 'تجهيز بوليصة الشحن',
    descriptionAr: 'تمت طباعة بوليصة الشحن وجارٍ تسليم الشحنة لشركة التوصيل.',
    tone: 'orange',
    stepIndex: 1,
  },
  shipped: {
    code: 'shipped',
    labelAr: 'في الشحن',
    descriptionAr: 'الشحنة في طريقها إليك مع مندوب التوصيل.',
    tone: 'orange',
    stepIndex: 2,
  },
  available: {
    code: 'available',
    labelAr: 'متاح للاستلام',
    descriptionAr: 'الشحنة متاحة لدى المندوب أو نقطة الاستلام.',
    tone: 'orange',
    stepIndex: 2,
  },
  collected: {
    code: 'collected',
    labelAr: 'تم التوصيل والتحصيل',
    descriptionAr: 'تم تسليم الطلب للعميل وتحصيل المبلغ بنجاح.',
    tone: 'success',
    stepIndex: 3,
  },
  holding: {
    code: 'holding',
    labelAr: 'طلب معلق مؤقتًا',
    descriptionAr: 'تم تعليق الطلب مؤقتًا لحين إعادة التواصل أو التأكيد.',
    tone: 'warning',
    stepIndex: 1,
  },
  skip: {
    code: 'skip',
    labelAr: 'تم تأجيل المحاولة',
    descriptionAr: 'تم تأجيل تسليم الشحنة أو تخطي المحاولة الحالية.',
    tone: 'warning',
    stepIndex: 2,
  },
  ask_to_exchange: {
    code: 'ask_to_exchange',
    labelAr: 'طلب استبدال',
    descriptionAr: 'تم تسجيل طلب استبدال للمنتج وجارٍ مراجعته.',
    tone: 'warning',
    stepIndex: 3,
  },
  returned_exchange: {
    code: 'returned_exchange',
    labelAr: 'تم الاستبدال',
    descriptionAr: 'تم استلام المرتجع وإتمام عملية الاستبدال.',
    tone: 'neutral',
    stepIndex: 3,
  },
  ask_to_return: {
    code: 'ask_to_return',
    labelAr: 'طلب استرجاع',
    descriptionAr: 'تم تسجيل طلب استرجاع وجارٍ متابعته مع شركة الشحن.',
    tone: 'warning',
    stepIndex: 3,
  },
  returned1: {
    code: 'returned1',
    labelAr: 'مرتجع (المرحلة الأولى)',
    descriptionAr: 'الطلب في مسار الإرجاع إلى المخزن.',
    tone: 'danger',
    stepIndex: 3,
  },
  returned2: {
    code: 'returned2',
    labelAr: 'مرتجع مكتمل',
    descriptionAr: 'تم إرجاع الشحنة إلى المخزن.',
    tone: 'danger',
    stepIndex: 3,
  },
  declined1: {
    code: 'declined1',
    labelAr: 'مرفوض من العميل',
    descriptionAr: 'تعذر إتمام التسليم لرفض استلام الشحنة.',
    tone: 'danger',
    stepIndex: 3,
  },
  declined2: {
    code: 'declined2',
    labelAr: 'ملغي / مرفوض نهائيًا',
    descriptionAr: 'تم إغلاق الطلب كطلب مرفوض أو ملغي.',
    tone: 'danger',
    stepIndex: 3,
  },
};

export interface SafkaProperty {
  _id: string;
  key: string;
  value: string;
  sale_price: number;
  is_available: boolean;
}

export interface SafkaFaq {
  _id?: string;
  question: string;
  answer: string;
}

export type PricingParseStatus =
  | 'parsed_both'
  | 'parsed_suggested_only'
  | 'parsed_commission_only'
  | 'unparseable';

export interface ParsedPricing {
  supplierPrice: number;
  suggestedPrice: number | null;
  commission: number | null;
  parseStatus: PricingParseStatus;
  displayStatus: 'suggested_available' | 'suggested_unavailable';
  discountBadge: string | null;
  rawNote: string | null;
}

export interface LocalCategory {
  slug: string;
  nameAr: string;
  nameEn: string;
  iconKey: 'electronics' | 'home' | 'fitness' | 'beauty' | 'accessories' | 'gaming' | 'general';
}

export interface SafkaProduct {
  _id: string;
  name: string;
  barcode?: string;
  sale_price: number;
  description?: string;
  image: string;
  images: string[];
  note?: string;
  properties: SafkaProperty[];
  faqs: SafkaFaq[];
  is_active: boolean;
  hasAvailableStock: boolean;
  pricing: ParsedPricing;
  category: LocalCategory;
}

export interface ProductsListResponse {
  totalItems: number;
  pages: number;
  currentPage: number;
  itemsPerPage: number;
  items: SafkaProduct[];
  categories: Array<LocalCategory & { count: number }>;
  source: 'live' | 'cache';
}

export interface SafkaCity {
  id: string;
  name: string;
  nameAr: string;
}

export interface SafkaGovernorate {
  _id: string;
  governorate: string;
  price: number;
  is_active: boolean;
  governorateName: string;
  governorateNameAr: string;
  cities: SafkaCity[];
}

export interface CartItem {
  productId: string;
  propertyId: string;
  productName: string;
  propertyLabel: string;
  image: string;
  quantity: number;
  supplierPriceSnapshot: number;
  suggestedPriceSnapshot: number | null;
  commissionSnapshot: number | null;
  unitPriceSnapshot: number;
  pricingAvailable: boolean;
}

export interface PricingConfigStatus {
  apiKeyConfigured: boolean;
  pricingRulesConfirmed: boolean;
  allowLiveOrders: boolean;
  webhookSecretConfigured: boolean;
  notes: string[];
}

export interface OrderLineInput {
  product: string;
  property: string;
  qty: number;
  expectedUnitPrice?: number | null;
  expectedSupplierPrice?: number;
}

export interface CreateOrderRequest {
  idempotencyKey: string;
  client_name: string;
  client_phone1: string;
  client_phone2?: string;
  client_address: string;
  shipping_governorate: string;
  city?: string;
  note?: string;
  items: OrderLineInput[];
}

export interface OrderConfirmation {
  id: number;
  safkaOrderId: string | null;
  serialNumber: string;
  status: OrderStatusCode;
  statusAr: string;
  customerName: string;
  governorateName: string;
  city: string | null;
  subtotal: number;
  shippingCost: number;
  commission: number;
  total: number;
  items: Array<{
    productId: string;
    propertyId: string;
    productName: string;
    propertyLabel: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  createdAt: string;
  whatsappUrl?: string;
  whatsappMessage?: string;
}

export interface OrderTrackingResponse {
  serialNumber: string;
  status: OrderStatusCode;
  statusMeta: OrderStatusMeta;
  createdAt: string;
  updatedAt: string;
  verifiedCustomer: boolean;
  customerSummary?: {
    customerName: string;
    governorateName: string;
    city: string | null;
    subtotal: number;
    shippingCost: number;
    total: number;
    items: Array<{
      productName: string;
      propertyLabel: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }>;
  };
  history: Array<{
    previousStatus: string | null;
    newStatus: string;
    statusAr: string;
    rejectionReason: string | null;
    createdAt: string;
  }>;
}
