import type { ParsedPricing, PricingConfigStatus } from '../../src/types/safka.ts';

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_ARABIC_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/**
 * Normalizes Arabic/Persian numerals, removes tatweel, normalizes thousand separators and whitespace.
 */
export function normalizePricingText(input: string): string {
  let out = input.replace(/\u0640/g, ''); // remove tatweel
  out = out.replace(/[٠-٩]/g, (ch) => String(ARABIC_INDIC_DIGITS.indexOf(ch)));
  out = out.replace(/[۰-۹]/g, (ch) => String(EASTERN_ARABIC_DIGITS.indexOf(ch)));
  // Normalize Arabic decimal/thousands marks and commas inside numbers: 1,250 or 1٬250 -> 1250
  out = out.replace(/(\d)[,،٬](\d{3})(?!\d)/g, '$1$2');
  out = out.replace(/٫/g, '.');
  out = out.replace(/\s+/g, ' ').trim();
  return out;
}

function parsePositiveNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

/**
 * Parses Safka `note` text for Suggested Selling Price and Marketer Commission.
 * Strictly obeys Pricing Rules:
 * 1. Never assumes suggestedPrice = sale_price + commission.
 * 2. Never invents prices when note is missing.
 * 3. Never infers an unstated commission.
 * 4. Marks unparseable if suggestedPrice cannot be extracted reliably.
 */
export function parseSafkaNotePricing(
  supplierPrice: number,
  rawNote?: string | null
): ParsedPricing {
  const cleanSupplier = Number.isFinite(Number(supplierPrice))
    ? Math.max(0, Number(supplierPrice))
    : 0;

  if (!rawNote || !rawNote.trim()) {
    return {
      supplierPrice: cleanSupplier,
      suggestedPrice: null,
      commission: null,
      parseStatus: 'unparseable',
      displayStatus: 'suggested_unavailable',
      discountBadge: null,
      rawNote: rawNote ?? null,
    };
  }

  const normalized = normalizePricingText(rawNote);

  const suggestedPatterns = [
    /(?:(?:ال)?سعر\s*(?:ال)?بيع\s*(?:ال)?مقترح|السعر\s*المقترح|سعر\s*مقترح|سعر\s*البيع)(?:\s*للمسو[قك])?\s*[:=\-–]?\s*(\d+(?:\.\d{1,2})?)/i,
    /(?:suggested\s*(?:selling)?\s*price|recommended\s*price)\s*[:=\-–]?\s*(\d+(?:\.\d{1,2})?)/i,
  ];

  const commissionPatterns = [
    /(?:عمولتك|العمولة\s*المقترحة|العمولة|عمولة(?:\s*المسو[قك])?)\s*[:=\-–]?\s*(\d+(?:\.\d{1,2})?)/i,
    /(?:commission)\s*[:=\-–]?\s*(\d+(?:\.\d{1,2})?)/i,
  ];

  let suggestedPrice: number | null = null;
  for (const rx of suggestedPatterns) {
    const match = normalized.match(rx);
    if (match?.[1]) {
      suggestedPrice = parsePositiveNumber(match[1]);
      if (suggestedPrice !== null) break;
    }
  }

  let commission: number | null = null;
  for (const rx of commissionPatterns) {
    const match = normalized.match(rx);
    if (match?.[1]) {
      commission = parsePositiveNumber(match[1]);
      if (commission !== null) break;
    }
  }

  // Extract explicit confirmed discount percentage only if clearly stated in note (e.g. "خصم 20%")
  let discountBadge: string | null = null;
  const discountMatch = normalized.match(/(?:خصم|تخفيض|discount)\s*[:=\-–]?\s*(\d{1,2})\s*%/i);
  if (discountMatch?.[1]) {
    const pct = Number(discountMatch[1]);
    if (pct > 0 && pct < 95) {
      discountBadge = `-${pct}%`;
    }
  }

  let parseStatus: ParsedPricing['parseStatus'] = 'unparseable';
  if (suggestedPrice !== null && commission !== null) {
    parseStatus = 'parsed_both';
  } else if (suggestedPrice !== null) {
    parseStatus = 'parsed_suggested_only';
  } else if (commission !== null) {
    parseStatus = 'parsed_commission_only';
  }

  return {
    supplierPrice: cleanSupplier,
    suggestedPrice,
    commission,
    parseStatus,
    displayStatus: suggestedPrice !== null ? 'suggested_available' : 'suggested_unavailable',
    discountBadge,
    rawNote,
  };
}

/**
 * Independent Pricing Configuration.
 * Prevents unconfirmed financial equations from running in production without explicit approval.
 */
export function getPricingConfigStatus(): PricingConfigStatus {
  const apiKeyConfigured = Boolean(process.env.SAFKA_API_KEY?.trim());
  const pricingRulesConfirmed = process.env.SAFKA_PRICING_RULES_CONFIRMED === 'true';
  const allowLiveOrders = process.env.SAFKA_ALLOW_LIVE_ORDERS === 'true';
  const webhookSecretConfigured = Boolean(process.env.SAFKA_WEBHOOK_SECRET?.trim());

  const notes: string[] = [];
  if (!apiKeyConfigured) {
    notes.push('مفتاح SAFKA_API_KEY غير مضبوط في متغيرات الخادم.');
  }
  if (!pricingRulesConfirmed) {
    notes.push(
      'قواعد حساب الإجمالي (total) والعمولة (commission) والشحن بانتظار التأكيد النهائي من منصة صفقة (SAFKA_PRICING_RULES_CONFIRMED=false).'
    );
  }
  if (!allowLiveOrders) {
    notes.push('إرسال الطلبات المالية الحية معطل حاليًا (SAFKA_ALLOW_LIVE_ORDERS=false).');
  }

  return {
    apiKeyConfigured,
    pricingRulesConfirmed,
    allowLiveOrders,
    webhookSecretConfigured,
    notes,
  };
}

export interface OrderPricingComputation {
  subtotal: number;
  shippingCost: number;
  commission: number;
  total: number;
  unitPrices: Map<string, number>;
  requiresConfirmationBlock: boolean;
  blockReasonAr: string | null;
}

export function computeVerifiedOrderFinancials(params: {
  items: Array<{
    productId: string;
    propertyId: string;
    quantity: number;
    supplierPrice: number;
    suggestedPrice: number | null;
    commission: number | null;
  }>;
  shippingCost: number;
}): OrderPricingComputation {
  const config = getPricingConfigStatus();
  const unitPrices = new Map<string, number>();

  let subtotal = 0;
  let totalCommission = 0;

  for (const item of params.items) {
    // Only use explicit suggestedPrice when available; fall back to supplierPrice only for internal preview calculation
    const unitPrice = item.suggestedPrice !== null ? item.suggestedPrice : item.supplierPrice;
    const key = `${item.productId}:${item.propertyId}`;
    unitPrices.set(key, unitPrice);
    subtotal += unitPrice * item.quantity;
    if (item.commission !== null) {
      totalCommission += item.commission * item.quantity;
    }
  }

  subtotal = Math.round(subtotal * 100) / 100;
  totalCommission = Math.round(totalCommission * 100) / 100;
  const shippingCost = Math.round(Math.max(0, params.shippingCost) * 100) / 100;
  const total = Math.round((subtotal + shippingCost) * 100) / 100;

  if (!config.pricingRulesConfirmed || !config.allowLiveOrders) {
    return {
      subtotal,
      shippingCost,
      commission: totalCommission,
      total,
      unitPrices,
      requiresConfirmationBlock: true,
      blockReasonAr:
        'لا يمكن إتمام الإطلاق المالي للطلب قبل تأكيد قواعد حساب الإجمالي والعمولة والشحن من صفقة وتفعيل متغيرات البيئة المعتمدة (SAFKA_PRICING_RULES_CONFIRMED و SAFKA_ALLOW_LIVE_ORDERS).',
    };
  }

  // Ensure every ordered item has a verified suggested price and commission before live submission
  const missingPricing = params.items.some(
    (item) => item.suggestedPrice === null || item.commission === null
  );
  if (missingPricing) {
    return {
      subtotal,
      shippingCost,
      commission: totalCommission,
      total,
      unitPrices,
      requiresConfirmationBlock: true,
      blockReasonAr:
        'أحد المنتجات المختارة لا يحتوي على سعر مقترح وعمولة مؤكدة من صفقة، لذا تم إيقاف إرسال الطلب حفاظًا على الدقة المالية.',
    };
  }

  return {
    subtotal,
    shippingCost,
    commission: totalCommission,
    total,
    unitPrices,
    requiresConfirmationBlock: false,
    blockReasonAr: null,
  };
}
