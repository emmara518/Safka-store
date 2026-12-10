import crypto from 'crypto';
import type {
  CreateOrderRequest,
  OrderConfirmation,
  OrderStatusCode,
  OrderTrackingResponse,
} from '../../src/types/safka.ts';
import { ORDER_STATUS_META } from '../../src/types/safka.ts';
import { getDb } from './db.ts';
import { computeVerifiedOrderFinancials } from './pricingService.ts';
import {
  createSafkaOrder,
  getProductDetails,
  getShippingGovernorates,
  SafkaApiError,
} from './safkaClient.ts';

const EGYPT_PHONE_REGEX = /^01[0125][0-9]{8}$/;

export class OrderValidationError extends Error {
  status: number;
  code: string;
  userMessageAr: string;
  details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    userMessageAr: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.userMessageAr = userMessageAr;
    this.details = details;
  }
}

function normalizePhone(raw: string): string {
  return raw
    .trim()
    .replace(/[٠-٩]/g, (ch) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)))
    .replace(/[\s\-()]/g, '');
}

export function validateOrderInput(input: CreateOrderRequest): {
  idempotencyKey: string;
  client_name: string;
  client_phone1: string;
  client_phone2?: string;
  client_address: string;
  shipping_governorate: string;
  city?: string;
  note?: string;
  items: CreateOrderRequest['items'];
} {
  const idempotencyKey = (input.idempotencyKey || '').trim();
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new OrderValidationError(
      400,
      'INVALID_IDEMPOTENCY_KEY',
      'Missing or invalid idempotency key',
      'تعذر التحقق من مفتاح أمان الطلب. يرجى تحديث الصفحة والمحاولة مرة أخرى.'
    );
  }

  const client_name = (input.client_name || '').trim();
  if (client_name.length < 3 || client_name.length > 120) {
    throw new OrderValidationError(
      400,
      'INVALID_CUSTOMER_NAME',
      'Invalid customer name',
      'يرجى إدخال الاسم الكامل بشكل صحيح (3 أحرف على الأقل).'
    );
  }

  const client_phone1 = normalizePhone(input.client_phone1 || '');
  if (!EGYPT_PHONE_REGEX.test(client_phone1)) {
    throw new OrderValidationError(
      400,
      'INVALID_PHONE_1',
      'Invalid Egyptian mobile phone',
      'يرجى إدخال رقم هاتف مصري صحيح مكون من 11 رقمًا يبدأ بـ 01.'
    );
  }

  let client_phone2: string | undefined;
  if (input.client_phone2 && input.client_phone2.trim()) {
    const normalized2 = normalizePhone(input.client_phone2);
    if (!EGYPT_PHONE_REGEX.test(normalized2)) {
      throw new OrderValidationError(
        400,
        'INVALID_PHONE_2',
        'Invalid secondary Egyptian mobile phone',
        'رقم الهاتف الإضافي غير صحيح. يرجى إدخال 11 رقمًا يبدأ بـ 01 أو تركه فارغًا.'
      );
    }
    client_phone2 = normalized2;
  }

  const client_address = (input.client_address || '').trim();
  if (client_address.length < 8 || client_address.length > 400) {
    throw new OrderValidationError(
      400,
      'INVALID_ADDRESS',
      'Invalid customer address',
      'يرجى كتابة العنوان بالتفصيل (8 أحرف على الأقل) لضمان وصول المندوب.'
    );
  }

  const shipping_governorate = (input.shipping_governorate || '').trim();
  if (!shipping_governorate) {
    throw new OrderValidationError(
      400,
      'MISSING_GOVERNORATE',
      'Missing shipping governorate ID',
      'يرجى اختيار المحافظة لحساب الشحن.'
    );
  }

  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 30) {
    throw new OrderValidationError(
      400,
      'INVALID_ITEMS',
      'Invalid order items list',
      'السلة فارغة أو تحتوي على عدد غير صالح من المنتجات.'
    );
  }

  for (const item of input.items) {
    if (!item.product || !item.property) {
      throw new OrderValidationError(
        400,
        'INVALID_ITEM_VARIANT',
        'Item missing product or property ID',
        'يرجى التأكد من اختيار مواصفات كل منتج قبل تأكيد الطلب.'
      );
    }
    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new OrderValidationError(
        400,
        'INVALID_ITEM_QTY',
        'Invalid item quantity',
        'الكمية المطلوبة لكل منتج يجب أن تكون بين 1 و 50.'
      );
    }
  }

  return {
    idempotencyKey,
    client_name,
    client_phone1,
    client_phone2,
    client_address,
    shipping_governorate,
    city: input.city?.trim() || undefined,
    note: input.note?.trim().slice(0, 500) || undefined,
    items: input.items,
  };
}

export async function submitOrder(rawInput: CreateOrderRequest): Promise<OrderConfirmation> {
  const clean = validateOrderInput(rawInput);
  const db = getDb();

  const requestHash = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        client_name: clean.client_name,
        client_phone1: clean.client_phone1,
        client_address: clean.client_address,
        shipping_governorate: clean.shipping_governorate,
        city: clean.city || '',
        items: clean.items.map((i) => ({ p: i.product, prop: i.property, q: i.qty })),
      })
    )
    .digest('hex');

  // 1. Check idempotency key to prevent duplicate orders
  const existingKey = db
    .prepare(`SELECT key, request_hash, response_snapshot FROM idempotency_keys WHERE key = ?`)
    .get(clean.idempotencyKey) as
    | { key: string; request_hash: string; response_snapshot: string | null }
    | undefined;

  if (existingKey) {
    if (existingKey.request_hash !== requestHash) {
      throw new OrderValidationError(
        409,
        'IDEMPOTENCY_CONFLICT',
        'Idempotency key reused with different payload',
        'تم استخدام مفتاح طلب مكرر ببيانات مختلفة. يرجى تحديث صفحة إتمام الطلب.'
      );
    }
    if (existingKey.response_snapshot) {
      return JSON.parse(existingKey.response_snapshot) as OrderConfirmation;
    }
    throw new OrderValidationError(
      409,
      'ORDER_IN_PROGRESS',
      'Order is already being processed',
      'جارٍ معالجة هذا الطلب بالفعل، يرجى الانتظار لحظات.'
    );
  }

  // Reserve idempotency slot
  db.prepare(
    `INSERT INTO idempotency_keys (key, request_hash) VALUES (?, ?)`
  ).run(clean.idempotencyKey, requestHash);

  try {
    // 2. Revalidate shipping governorate live from Safka price-list (never trust client price)
    const governorates = await getShippingGovernorates({ bypassCache: true });
    const governorate = governorates.find((g) => g._id === clean.shipping_governorate);
    if (!governorate) {
      throw new OrderValidationError(
        400,
        'GOVERNORATE_UNAVAILABLE',
        'Selected governorate is no longer active',
        'المحافظة المختارة غير متاحة للشحن حاليًا. يرجى اختيار محافظة أخرى.'
      );
    }

    // 3. Revalidate every item live from Safka GET /product/:productId (bypass cache!)
    const verifiedItems: Array<{
      productId: string;
      propertyId: string;
      productName: string;
      propertyLabel: string;
      quantity: number;
      supplierPrice: number;
      suggestedPrice: number | null;
      commission: number | null;
      unitPrice: number;
    }> = [];

    const priceChanges: string[] = [];

    for (const line of clean.items) {
      const liveProduct = await getProductDetails(line.product, { bypassCache: true });
      if (!liveProduct.is_active) {
        throw new OrderValidationError(
          409,
          'PRODUCT_INACTIVE',
          `Product ${liveProduct._id} is inactive`,
          `المنتج "${liveProduct.name}" لم يعد متاحًا حاليًا.`
        );
      }

      const prop = liveProduct.properties.find((p) => p._id === line.property);
      if (!prop || !prop.is_available) {
        throw new OrderValidationError(
          409,
          'PROPERTY_UNAVAILABLE',
          `Property ${line.property} unavailable`,
          `المواصفة المختارة للمنتج "${liveProduct.name}" غير متوفرة حاليًا.`
        );
      }

      const liveSupplierPrice = prop.sale_price || liveProduct.sale_price;
      const liveSuggestedPrice = liveProduct.pricing.suggestedPrice;
      const liveUnitPrice = liveSuggestedPrice !== null ? liveSuggestedPrice : liveSupplierPrice;

      if (
        typeof line.expectedUnitPrice === 'number' &&
        Math.abs(line.expectedUnitPrice - liveUnitPrice) > 0.01
      ) {
        priceChanges.push(
          `تغير سعر "${liveProduct.name}" من ${line.expectedUnitPrice} ج.م إلى ${liveUnitPrice} ج.م`
        );
      }

      verifiedItems.push({
        productId: liveProduct._id,
        propertyId: prop._id,
        productName: liveProduct.name,
        propertyLabel: `${prop.key}: ${prop.value}`,
        quantity: Number(line.qty),
        supplierPrice: liveSupplierPrice,
        suggestedPrice: liveSuggestedPrice,
        commission: liveProduct.pricing.commission,
        unitPrice: liveUnitPrice,
      });
    }

    if (priceChanges.length > 0) {
      throw new OrderValidationError(
        409,
        'PRICE_CHANGED',
        'Product prices updated since added to cart',
        `تم تحديث الأسعار من صفقة: ${priceChanges.join('، ')}. يرجى مراجعة السلة قبل التأكيد.`,
        { priceChanges }
      );
    }

    // 4. Validate financial configuration before dispatching to Safka
    const financials = computeVerifiedOrderFinancials({
      items: verifiedItems,
      shippingCost: governorate.price,
    });

    if (financials.requiresConfirmationBlock) {
      throw new OrderValidationError(
        409,
        'FINANCIAL_RULES_UNCONFIRMED',
        'Pricing rules require confirmation before live submission',
        financials.blockReasonAr ||
          'قواعد الاحتساب المالي غير مؤكدة بعد، يرجى مراجعة إعدادات الخادم.'
      );
    }

    // 5. Submit real order to Safka API
    const safkaResponse = await createSafkaOrder({
      client_name: clean.client_name,
      client_phone1: clean.client_phone1,
      ...(clean.client_phone2 ? { client_phone2: clean.client_phone2 } : {}),
      client_address: clean.client_address,
      shipping_governorate: governorate._id,
      ...(clean.city ? { city: clean.city } : {}),
      ...(clean.note ? { note: clean.note } : {}),
      commission: financials.commission,
      total: financials.total,
      items: verifiedItems.map((i) => ({
        product: i.productId,
        property: i.propertyId,
        qty: i.quantity,
      })),
    });

    const normalizedStatus = (
      safkaResponse.data.status in ORDER_STATUS_META ? safkaResponse.data.status : 'pending'
    ) as OrderStatusCode;
    const statusAr = ORDER_STATUS_META[normalizedStatus].labelAr;

    const pricingSnapshot = JSON.stringify({
      subtotal: financials.subtotal,
      shippingCost: financials.shippingCost,
      commission: financials.commission,
      total: financials.total,
      governorateId: governorate._id,
      governorateName: governorate.governorateNameAr,
      capturedAt: new Date().toISOString(),
    });

    // 6. Persist order + items + status history in SQLite
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        safka_order_id, serial_number, customer_name, customer_phone, customer_phone2,
        customer_address, governorate_id, governorate_name, city, note,
        subtotal, shipping_cost, commission, total, status, pricing_snapshot
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertOrder.run(
      safkaResponse.data._id,
      safkaResponse.data.serial_number,
      clean.client_name,
      clean.client_phone1,
      clean.client_phone2 || null,
      clean.client_address,
      governorate._id,
      governorate.governorateNameAr,
      clean.city || null,
      clean.note || null,
      financials.subtotal,
      financials.shippingCost,
      financials.commission,
      financials.total,
      normalizedStatus,
      pricingSnapshot
    );

    const orderId = Number(result.lastInsertRowid);

    const insertItem = db.prepare(`
      INSERT INTO order_items (
        order_id, product_id, property_id, product_name_snapshot, property_snapshot,
        unit_price, supplier_price_snapshot, suggested_price_snapshot, commission_snapshot,
        quantity, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const confirmedItems: OrderConfirmation['items'] = [];
    for (const item of verifiedItems) {
      const lineTotal = Math.round(item.unitPrice * item.quantity * 100) / 100;
      insertItem.run(
        orderId,
        item.productId,
        item.propertyId,
        item.productName,
        item.propertyLabel,
        item.unitPrice,
        item.supplierPrice,
        item.suggestedPrice,
        item.commission,
        item.quantity,
        lineTotal
      );
      confirmedItems.push({
        productId: item.productId,
        propertyId: item.propertyId,
        productName: item.productName,
        propertyLabel: item.propertyLabel,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal,
      });
    }

    db.prepare(
      `INSERT INTO order_status_history (order_id, previous_status, new_status, status_ar, event_dedup_key)
       VALUES (?, NULL, ?, ?, ?)`
    ).run(orderId, normalizedStatus, statusAr, `init:${orderId}:${normalizedStatus}`);

    const confirmation: OrderConfirmation = {
      id: orderId,
      safkaOrderId: safkaResponse.data._id,
      serialNumber: safkaResponse.data.serial_number,
      status: normalizedStatus,
      statusAr,
      customerName: clean.client_name,
      governorateName: governorate.governorateNameAr,
      city: clean.city || null,
      subtotal: financials.subtotal,
      shippingCost: financials.shippingCost,
      commission: financials.commission,
      total: financials.total,
      items: confirmedItems,
      createdAt: new Date().toISOString(),
    };

    db.prepare(
      `UPDATE idempotency_keys SET order_id = ?, response_snapshot = ? WHERE key = ?`
    ).run(orderId, JSON.stringify(confirmation), clean.idempotencyKey);

    return confirmation;
  } catch (err) {
    // Allow retry with a fresh attempt if validation/pre-submission failed before Safka accepted an order
    if (!(err instanceof SafkaApiError && err.code === 'SAFKA_TIMEOUT')) {
      db.prepare(`DELETE FROM idempotency_keys WHERE key = ? AND order_id IS NULL`).run(
        clean.idempotencyKey
      );
    }
    throw err;
  }
}

export function getStoreWhatsAppNumber(): string {
  const raw = (process.env.STORE_WHATSAPP_NUMBER || '201007627721').trim().replace(/[^\d]/g, '');
  if (raw.startsWith('01') && raw.length === 11) {
    return `2${raw}`;
  }
  return raw || '201007627721';
}

export function buildWhatsAppOrderMessage(params: {
  serialNumber: string;
  customerName: string;
  phone1: string;
  phone2?: string;
  governorateName: string;
  city?: string;
  address: string;
  note?: string;
  items: Array<{
    productName: string;
    propertyLabel: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  shippingCost: number;
  total: number;
}): { message: string; whatsappUrl: string } {
  const lines: string[] = [
    `طلب جديد من متجر الصفقة | SAFKA`,
    `رقم الطلب: ${params.serialNumber}`,
    ``,
    `بيانات العميل:`,
    `الاسم: ${params.customerName}`,
    `الهاتف: ${params.phone1}`,
    ...(params.phone2 ? [`هاتف إضافي: ${params.phone2}`] : []),
    `المحافظة: ${params.governorateName}`,
    ...(params.city ? [`المدينة/المنطقة: ${params.city}`] : []),
    `العنوان: ${params.address}`,
    ...(params.note ? [`ملاحظات: ${params.note}`] : []),
    ``,
    `المنتجات:`,
    ...params.items.map(
      (i) =>
        `- ${i.productName} (${i.propertyLabel}) × ${i.quantity} = ${i.lineTotal} ج.م`
    ),
    ``,
    `إجمالي المنتجات: ${params.subtotal} ج.م`,
    `تكلفة الشحن: ${params.shippingCost} ج.م`,
    `الإجمالي المطلوب (الدفع عند الاستلام): ${params.total} ج.م`,
  ];

  const message = lines.join('\n');
  const waNumber = getStoreWhatsAppNumber();
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  return { message, whatsappUrl };
}

function generateOrderSerialNumber(): string {
  const randomDigits = crypto.randomInt(100000, 999999);
  return `SF-${randomDigits}`;
}

export async function submitWhatsAppOrder(
  rawInput: CreateOrderRequest
): Promise<OrderConfirmation> {
  const clean = validateOrderInput(rawInput);
  const db = getDb();

  const requestHash = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        mode: 'whatsapp',
        client_name: clean.client_name,
        client_phone1: clean.client_phone1,
        client_address: clean.client_address,
        shipping_governorate: clean.shipping_governorate,
        city: clean.city || '',
        items: clean.items.map((i) => ({ p: i.product, prop: i.property, q: i.qty })),
      })
    )
    .digest('hex');

  const existingKey = db
    .prepare(`SELECT key, request_hash, response_snapshot FROM idempotency_keys WHERE key = ?`)
    .get(clean.idempotencyKey) as
    | { key: string; request_hash: string; response_snapshot: string | null }
    | undefined;

  if (existingKey) {
    if (existingKey.request_hash !== requestHash) {
      throw new OrderValidationError(
        409,
        'IDEMPOTENCY_CONFLICT',
        'Idempotency key reused with different payload',
        'تم استخدام مفتاح طلب مكرر ببيانات مختلفة. يرجى تحديث صفحة إتمام الطلب.'
      );
    }
    if (existingKey.response_snapshot) {
      return JSON.parse(existingKey.response_snapshot) as OrderConfirmation;
    }
    throw new OrderValidationError(
      409,
      'ORDER_IN_PROGRESS',
      'Order is already being processed',
      'جارٍ تجهيز هذا الطلب بالفعل، يرجى الانتظار لحظات.'
    );
  }

  db.prepare(`INSERT INTO idempotency_keys (key, request_hash) VALUES (?, ?)`).run(
    clean.idempotencyKey,
    requestHash
  );

  try {
    const governorates = await getShippingGovernorates({ bypassCache: true });
    const governorate = governorates.find((g) => g._id === clean.shipping_governorate);
    if (!governorate) {
      throw new OrderValidationError(
        400,
        'GOVERNORATE_UNAVAILABLE',
        'Selected governorate is no longer active',
        'المحافظة المختارة غير متاحة للشحن حاليًا. يرجى اختيار محافظة أخرى.'
      );
    }

    const verifiedItems: Array<{
      productId: string;
      propertyId: string;
      productName: string;
      propertyLabel: string;
      quantity: number;
      supplierPrice: number;
      suggestedPrice: number | null;
      commission: number | null;
      unitPrice: number;
    }> = [];

    const priceChanges: string[] = [];

    for (const line of clean.items) {
      const liveProduct = await getProductDetails(line.product, { bypassCache: true });
      if (!liveProduct.is_active) {
        throw new OrderValidationError(
          409,
          'PRODUCT_INACTIVE',
          `Product ${liveProduct._id} is inactive`,
          `المنتج "${liveProduct.name}" لم يعد متاحًا حاليًا.`
        );
      }

      const prop = liveProduct.properties.find((p) => p._id === line.property);
      if (!prop || !prop.is_available) {
        throw new OrderValidationError(
          409,
          'PROPERTY_UNAVAILABLE',
          `Property ${line.property} unavailable`,
          `المواصفة المختارة للمنتج "${liveProduct.name}" غير متوفرة حاليًا.`
        );
      }

      const liveSupplierPrice = prop.sale_price || liveProduct.sale_price;
      const liveSellingPrice = liveProduct.pricing.suggestedPrice;
      if (liveSellingPrice === null) {
        throw new OrderValidationError(
          409,
          'SELLING_PRICE_UNAVAILABLE',
          `Selling price unavailable for ${liveProduct._id}`,
          `سعر البيع للمنتج "${liveProduct.name}" غير متاح حاليًا.`
        );
      }

      if (
        typeof line.expectedUnitPrice === 'number' &&
        Math.abs(line.expectedUnitPrice - liveSellingPrice) > 0.01
      ) {
        priceChanges.push(
          `تغير سعر "${liveProduct.name}" من ${line.expectedUnitPrice} ج.م إلى ${liveSellingPrice} ج.م`
        );
      }

      verifiedItems.push({
        productId: liveProduct._id,
        propertyId: prop._id,
        productName: liveProduct.name,
        propertyLabel: prop.key ? `${prop.key}: ${prop.value}` : prop.value,
        quantity: Number(line.qty),
        supplierPrice: liveSupplierPrice,
        suggestedPrice: liveSellingPrice,
        commission: liveProduct.pricing.commission,
        unitPrice: liveSellingPrice,
      });
    }

    if (priceChanges.length > 0) {
      throw new OrderValidationError(
        409,
        'PRICE_CHANGED',
        'Product prices updated since added to cart',
        `تم تحديث الأسعار: ${priceChanges.join('، ')}. يرجى مراجعة السلة قبل التأكيد.`,
        { priceChanges }
      );
    }

    let subtotal = 0;
    let totalCommission = 0;
    for (const item of verifiedItems) {
      subtotal += item.unitPrice * item.quantity;
      if (item.commission !== null) {
        totalCommission += item.commission * item.quantity;
      }
    }
    subtotal = Math.round(subtotal * 100) / 100;
    totalCommission = Math.round(totalCommission * 100) / 100;
    const shippingCost = Math.round(Math.max(0, governorate.price) * 100) / 100;
    const total = Math.round((subtotal + shippingCost) * 100) / 100;

    let serialNumber = generateOrderSerialNumber();
    for (let attempt = 0; attempt < 5; attempt++) {
      const exists = db
        .prepare(`SELECT id FROM orders WHERE serial_number = ?`)
        .get(serialNumber);
      if (!exists) break;
      serialNumber = generateOrderSerialNumber();
    }

    const pricingSnapshot = JSON.stringify({
      channel: 'whatsapp',
      subtotal,
      shippingCost,
      commission: totalCommission,
      total,
      governorateId: governorate._id,
      governorateName: governorate.governorateNameAr,
      capturedAt: new Date().toISOString(),
    });

    const normalizedStatus: OrderStatusCode = 'pending';
    const statusAr = ORDER_STATUS_META[normalizedStatus].labelAr;

    const result = db
      .prepare(
        `INSERT INTO orders (
          safka_order_id, serial_number, customer_name, customer_phone, customer_phone2,
          customer_address, governorate_id, governorate_name, city, note,
          subtotal, shipping_cost, commission, total, status, pricing_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        null,
        serialNumber,
        clean.client_name,
        clean.client_phone1,
        clean.client_phone2 || null,
        clean.client_address,
        governorate._id,
        governorate.governorateNameAr,
        clean.city || null,
        clean.note || null,
        subtotal,
        shippingCost,
        totalCommission,
        total,
        normalizedStatus,
        pricingSnapshot
      );

    const orderId = Number(result.lastInsertRowid);

    const insertItem = db.prepare(`
      INSERT INTO order_items (
        order_id, product_id, property_id, product_name_snapshot, property_snapshot,
        unit_price, supplier_price_snapshot, suggested_price_snapshot, commission_snapshot,
        quantity, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const confirmedItems: OrderConfirmation['items'] = [];
    for (const item of verifiedItems) {
      const lineTotal = Math.round(item.unitPrice * item.quantity * 100) / 100;
      insertItem.run(
        orderId,
        item.productId,
        item.propertyId,
        item.productName,
        item.propertyLabel,
        item.unitPrice,
        item.supplierPrice,
        item.suggestedPrice,
        item.commission,
        item.quantity,
        lineTotal
      );
      confirmedItems.push({
        productId: item.productId,
        propertyId: item.propertyId,
        productName: item.productName,
        propertyLabel: item.propertyLabel,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal,
      });
    }

    db.prepare(
      `INSERT INTO order_status_history (order_id, previous_status, new_status, status_ar, event_dedup_key)
       VALUES (?, NULL, ?, ?, ?)`
    ).run(orderId, normalizedStatus, statusAr, `init:${orderId}:${normalizedStatus}`);

    const { message: whatsappMessage, whatsappUrl } = buildWhatsAppOrderMessage({
      serialNumber,
      customerName: clean.client_name,
      phone1: clean.client_phone1,
      phone2: clean.client_phone2,
      governorateName: governorate.governorateNameAr,
      city: clean.city,
      address: clean.client_address,
      note: clean.note,
      items: confirmedItems,
      subtotal,
      shippingCost,
      total,
    });

    const confirmation: OrderConfirmation = {
      id: orderId,
      safkaOrderId: null,
      serialNumber,
      status: normalizedStatus,
      statusAr,
      customerName: clean.client_name,
      governorateName: governorate.governorateNameAr,
      city: clean.city || null,
      subtotal,
      shippingCost,
      commission: totalCommission,
      total,
      items: confirmedItems,
      createdAt: new Date().toISOString(),
      whatsappUrl,
      whatsappMessage,
    };

    db.prepare(
      `UPDATE idempotency_keys SET order_id = ?, response_snapshot = ? WHERE key = ?`
    ).run(orderId, JSON.stringify(confirmation), clean.idempotencyKey);

    return confirmation;
  } catch (err) {
    db.prepare(`DELETE FROM idempotency_keys WHERE key = ? AND order_id IS NULL`).run(
      clean.idempotencyKey
    );
    throw err;
  }
}

export function trackOrderBySerial(
  serialNumber: string,
  phoneVerification?: string
): OrderTrackingResponse | null {
  const db = getDb();
  const cleanSerial = serialNumber.trim();
  if (!cleanSerial) return null;

  const order = db
    .prepare(
      `SELECT id, serial_number, customer_name, customer_phone, governorate_name, city,
              subtotal, shipping_cost, total, status, created_at, updated_at
       FROM orders
       WHERE serial_number = ? OR safka_order_id = ?`
    )
    .get(cleanSerial, cleanSerial) as
    | {
        id: number;
        serial_number: string;
        customer_name: string;
        customer_phone: string;
        governorate_name: string | null;
        city: string | null;
        subtotal: number;
        shipping_cost: number;
        total: number;
        status: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;

  if (!order) return null;

  const historyRows = db
    .prepare(
      `SELECT previous_status, new_status, status_ar, rejection_reason, created_at
       FROM order_status_history
       WHERE order_id = ?
       ORDER BY id ASC`
    )
    .all(order.id) as Array<{
    previous_status: string | null;
    new_status: string;
    status_ar: string;
    rejection_reason: string | null;
    created_at: string;
  }>;

  const statusCode = (
    order.status in ORDER_STATUS_META ? order.status : 'pending'
  ) as OrderStatusCode;

  // Security safeguard: Do NOT expose customer PII (name, city, prices, items) without phone verification
  let verifiedCustomer = false;
  if (phoneVerification && phoneVerification.trim()) {
    const cleanPhoneInput = normalizePhone(phoneVerification);
    const storedPhone = normalizePhone(order.customer_phone);
    if (
      cleanPhoneInput === storedPhone ||
      (cleanPhoneInput.length >= 4 && storedPhone.endsWith(cleanPhoneInput))
    ) {
      verifiedCustomer = true;
    }
  }

  let customerSummary: OrderTrackingResponse['customerSummary'];
  if (verifiedCustomer) {
    const itemsRows = db
      .prepare(
        `SELECT product_name_snapshot, property_snapshot, unit_price, quantity, line_total
         FROM order_items
         WHERE order_id = ?`
      )
      .all(order.id) as Array<{
      product_name_snapshot: string;
      property_snapshot: string;
      unit_price: number;
      quantity: number;
      line_total: number;
    }>;

    customerSummary = {
      customerName: order.customer_name,
      governorateName: order.governorate_name || '',
      city: order.city,
      subtotal: order.subtotal,
      shippingCost: order.shipping_cost,
      total: order.total,
      items: itemsRows.map((i) => ({
        productName: i.product_name_snapshot,
        propertyLabel: i.property_snapshot,
        unitPrice: i.unit_price,
        quantity: i.quantity,
        lineTotal: i.line_total,
      })),
    };
  }

  return {
    serialNumber: order.serial_number,
    status: statusCode,
    statusMeta: ORDER_STATUS_META[statusCode],
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    verifiedCustomer,
    customerSummary,
    history: historyRows.map((h) => ({
      previousStatus: h.previous_status,
      newStatus: h.new_status,
      statusAr: h.status_ar,
      rejectionReason: h.rejection_reason,
      createdAt: h.created_at,
    })),
  };
}
