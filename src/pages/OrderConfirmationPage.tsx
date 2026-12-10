import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { useToast } from '../components/Toast';
import { Button, EmptyState, formatEgp } from '../components/ui';
import { useRouter } from '../lib/router';
import type { OrderConfirmation } from '../types/safka';

export function OrderConfirmationPage({ serialNumber }: { serialNumber: string }) {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const [copiedSerial, setCopiedSerial] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const serialTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (serialTimerRef.current) clearTimeout(serialTimerRef.current);
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
    };
  }, []);

  const order = useMemo<OrderConfirmation | null>(() => {
    try {
      const raw = sessionStorage.getItem(`safka_order_confirmation_${serialNumber}`);
      return raw ? (JSON.parse(raw) as OrderConfirmation) : null;
    } catch {
      return null;
    }
  }, [serialNumber]);

  const handleCopySerial = async () => {
    try {
      await navigator.clipboard.writeText(serialNumber);
      setCopiedSerial(true);
      showToast('تم نسخ رقم الطلب', 'success');
      if (serialTimerRef.current) clearTimeout(serialTimerRef.current);
      serialTimerRef.current = setTimeout(() => setCopiedSerial(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyMessage = async () => {
    if (!order?.whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(order.whatsappMessage);
      setCopiedMsg(true);
      showToast('تم نسخ رسالة الطلب', 'success');
      if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
      msgTimerRef.current = setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!order && !serialNumber) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-8">
        <EmptyState
          variant="orders"
          title="لا توجد بيانات طلب"
          description="يمكنك تتبع طلبك مباشرة من صفحة تتبع الطلبات باستخدام الرقم التسلسلي."
          actionLabel="تتبع الطلب"
          onAction={() => navigate('/track')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8 space-y-6 text-center">
      <div className="w-28 h-28 rounded-2xl bg-[#F7F7F7] border border-[#E8E8E8] flex items-center justify-center mx-auto overflow-hidden">
        <img
          src="/assets/illustrations/order-success.svg"
          alt="تم تجهيز الطلب بنجاح"
          width={112}
          height={112}
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain p-2"
        />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-[#171717]">تم تجهيز طلبك بنجاح!</h1>
        <p className="text-sm text-neutral-600 leading-relaxed">
          اضغط على زر واتساب بالأسفل لإرسال تفاصيل طلبك مباشرة إلى خدمة العملاء على الرقم{' '}
          <span className="font-en font-bold text-[#171717]" dir="ltr">
            01007627721
          </span>{' '}
          لتأكيد الشحن.
        </p>
      </div>

      {order?.whatsappUrl && (
        <div className="space-y-2.5">
          <a
            href={order.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[52px] w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#16834A] hover:bg-[#13703F] text-white font-extrabold text-base px-6 py-3 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            <span>إرسال الطلب الآن عبر واتساب</span>
          </a>

          {order.whatsappMessage && (
            <button
              type="button"
              onClick={handleCopyMessage}
              className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] hover:bg-[#EFEFEF] text-xs sm:text-sm font-bold text-[#171717] px-4 py-2 cursor-pointer"
            >
              {copiedMsg ? (
                <>
                  <Check className="w-4 h-4 text-[#16834A]" />
                  <span>تم نسخ تفاصيل الطلب</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>نسخ رسالة الطلب</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-4 inline-flex items-center gap-3">
        <div className="text-right">
          <p className="text-xs text-neutral-500">رقم الطلب</p>
          <p className="font-en text-lg font-extrabold text-[#171717] tabular-nums" dir="ltr">
            {serialNumber}
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopySerial}
          aria-label="نسخ رقم الطلب"
          className="w-10 h-10 rounded-xl bg-white border border-[#E8E8E8] flex items-center justify-center text-[#171717] hover:border-[#FF7900] cursor-pointer"
        >
          {copiedSerial ? (
            <Check className="w-4 h-4 text-[#16834A]" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </button>
      </div>

      {order && (
        <div className="rounded-2xl border border-[#E8E8E8] bg-white p-5 text-right space-y-3 text-sm">
          <h2 className="font-extrabold text-[#171717]">ملخص الطلب</h2>
          <div className="space-y-1.5 text-neutral-600">
            {order.items.map((i, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <span className="truncate">
                  {i.productName} × {i.quantity}
                </span>
                <span className="font-bold text-[#171717] tabular-nums">
                  {formatEgp(i.lineTotal)}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E8E8E8] space-y-1">
            <div className="flex justify-between text-neutral-600">
              <span>الشحن ({order.governorateName})</span>
              <span className="tabular-nums font-bold">{formatEgp(order.shippingCost)}</span>
            </div>
            <div className="flex justify-between font-extrabold text-[#171717] pt-1">
              <span>الإجمالي المطلوب عند الاستلام</span>
              <span className="text-[#D93636] tabular-nums">{formatEgp(order.total)}</span>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2.5 pt-2">
        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => navigate(`/track?serial=${encodeURIComponent(serialNumber)}`)}
        >
          تتبع الطلب
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="md"
          fullWidth
          onClick={() => navigate('/')}
        >
          العودة للرئيسية
        </Button>
      </div>
    </div>
  );
}
