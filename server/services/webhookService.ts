import crypto from 'crypto';
import type { OrderStatusCode } from '../../src/types/safka.ts';
import { ORDER_STATUS_META } from '../../src/types/safka.ts';
import { getDb } from './db.ts';

export interface WebhookResult {
  accepted: boolean;
  duplicate?: boolean;
  orderFound: boolean;
  newStatus?: string;
}

export function verifyWebhookSecret(providedSecret: string): boolean {
  const expected = process.env.SAFKA_WEBHOOK_SECRET?.trim();
  if (!expected) {
    return false;
  }
  const a = Buffer.from(providedSecret || '', 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Processes Safka webhook updates (`order.status.updated`).
 * Note: Secret URL path alone is not cryptographic sender authentication because Safka
 * does not document an HMAC signature header yet. We strictly validate payload structure,
 * match against existing orders in D1/SQLite, and deduplicate events.
 */
export function processSafkaWebhook(payload: Record<string, unknown>): WebhookResult {
  const eventName = typeof payload.event === 'string' ? payload.event : 'order.status.updated';
  const data = (
    payload.data && typeof payload.data === 'object' ? payload.data : payload
  ) as Record<string, unknown>;

  const safkaOrderId = String(data._id || data.order_id || data.orderId || '');
  const serialNumber = String(data.serial_number || data.serialNumber || '');
  const rawStatus = String(data.status || data.new_status || '').trim();
  const rejectionReason =
    typeof data.rejection_reason === 'string'
      ? data.rejection_reason
      : typeof data.reason === 'string'
        ? data.reason
        : typeof data.return_reason === 'string'
          ? data.return_reason
          : null;

  if (!rawStatus || (!safkaOrderId && !serialNumber)) {
    throw new Error('INVALID_WEBHOOK_PAYLOAD');
  }

  const db = getDb();
  const order = db
    .prepare(
      `SELECT id, status FROM orders WHERE safka_order_id = ? OR serial_number = ? LIMIT 1`
    )
    .get(safkaOrderId, serialNumber) as { id: number; status: string } | undefined;

  if (!order) {
    return { accepted: true, orderFound: false };
  }

  const statusCode = (rawStatus in ORDER_STATUS_META ? rawStatus : 'pending') as OrderStatusCode;
  const statusAr = ORDER_STATUS_META[statusCode]?.labelAr || rawStatus;

  const eventId = typeof payload.event_id === 'string' ? payload.event_id : '';
  const dedupKey = eventId
    ? `evt:${eventId}`
    : `hash:${crypto
        .createHash('sha256')
        .update(`${order.id}:${eventName}:${rawStatus}:${rejectionReason || ''}:${String(data.updatedAt || data.updated_at || '')}`)
        .digest('hex')}`;

  const existingEvent = db
    .prepare(`SELECT id FROM order_status_history WHERE event_dedup_key = ?`)
    .get(dedupKey);

  if (existingEvent) {
    return { accepted: true, duplicate: true, orderFound: true, newStatus: rawStatus };
  }

  db.prepare(
    `INSERT INTO order_status_history (
       order_id, previous_status, new_status, status_ar, rejection_reason, event_payload, event_dedup_key
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    order.id,
    order.status,
    rawStatus,
    statusAr,
    rejectionReason,
    JSON.stringify(payload),
    dedupKey
  );

  db.prepare(`UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    rawStatus,
    order.id
  );

  return {
    accepted: true,
    duplicate: false,
    orderFound: true,
    newStatus: rawStatus,
  };
}
