import React, { useCallback, useEffect, useState } from 'react';
import { Check, Lock, Search, Truck, X } from 'lucide-react';
import { Button, EmptyState, ErrorState, formatEgp } from '../components/ui';
import { ClientApiError, trackOrderApi } from '../lib/api';
import { useRouter } from '../lib/router';
import type { OrderTrackingResponse } from '../types/safka';

const STANDARD_STEPS = [
  'تم استلام الطلب',
  'جار التحضير',
  'في الشحن',
  'تم التوصيل',
];

export function OrderTrackingPage() {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const initialSerial = params.get('serial') || '';

  const [serialInput, setSerialInput] = useState(initialSerial);
  const [phoneInput, setPhoneInput] = useState('');
  const [result, setResult] = useState<OrderTrackingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  const performLookup = useCallback(async (serial: string, phone?: string) => {
    const clean = serial.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const data = await trackOrderApi(clean, phone?.trim() || undefined);
      setResult(data);
    } catch (err) {
      setResult(null);
      if (err instanceof ClientApiError) {
        setError({ message: err.messageAr, code: err.code });
      } else {
        setError({ message: 'تعذر الاستعلام عن حالة الطلب حاليًا.' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSerialInput(initialSerial);
    if (initialSerial) {
      performLookup(initialSerial);
    } else {
      setResult(null);
      setError(null);
    }
  }, [initialSerial, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialInput.trim()) return;
    navigate(`/track?serial=${encodeURIComponent(serialInput.trim())}`, { replace: true });
    performLookup(serialInput, phoneInput);
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
      <div className="text-center sm:text-right space-y-1">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717]">تتبع الطلب</h1>
        <p className="text-xs sm:text-sm text-neutral-500">أدخل رقم الطلب لمتابعة حالته خطوة بخطوة</p>
      </div>

      {/* Rounded Search Pill with Circular Orange Action Button */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center bg-[#F7F7F7] border border-[#E8E8E8] rounded-full p-1.5 pr-4 focus-within:border-[#FF7900] focus-within:bg-white transition-colors">
          <input
            id="serial_search"
            type="text"
            dir="ltr"
            value={serialInput}
            onChange={(e) => setSerialInput(e.target.value)}
            placeholder="SF-458921"
            aria-label="أدخل رقم الطلب"
            className="flex-1 bg-transparent text-sm text-left font-en font-semibold text-[#171717] focus:outline-none px-2"
          />
          <button
            type="submit"
            disabled={loading}
            aria-label="بحث عن الطلب"
            className="w-10 h-10 rounded-full bg-[#FF7900] hover:bg-[#E66D00] text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        <input
          id="phone_verify"
          type="tel"
          dir="ltr"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          placeholder="رقم الهاتف أو آخر 4 أرقام لعرض تفاصيل الفاتورة (اختياري)"
          aria-label="رقم الهاتف للتحقق"
          className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white px-3.5 text-xs sm:text-sm text-left font-en focus:outline-none focus:border-[#FF7900]"
        />

        <Button type="submit" variant="charcoal" size="md" fullWidth disabled={loading}>
          {loading ? 'جارٍ البحث...' : 'عرض حالة الطلب'}
        </Button>
      </form>

      {error && (
        <ErrorState
          title="تعذر العثور على الطلب"
          message={error.message}
          code={error.code}
        />
      )}

      {!loading && !error && !result && (
        <EmptyState
          variant="orders"
          title="تابع شحنتك في أي وقت"
          description="أدخل الرقم التسلسلي للطلب (مثل SF-458921) الذي حصلت عليه بعد إتمام الشراء لعرض مراحل التجهيز والتوصيل."
          actionLabel="تصفح المنتجات"
          onAction={() => navigate('/products')}
        />
      )}

      {result && (
        <div className="space-y-5">
          {/* Vertical Timeline Card */}
          <div className="rounded-2xl border border-[#E8E8E8] bg-white p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E8E8E8] pb-3.5">
              <div>
                <p className="text-xs text-neutral-500">رقم الطلب</p>
                <p className="font-en text-base sm:text-lg font-extrabold text-[#171717] tabular-nums" dir="ltr">
                  {result.serialNumber}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                  result.statusMeta.tone === 'success'
                    ? 'bg-[#16834A]/10 text-[#16834A]'
                    : result.statusMeta.tone === 'danger'
                      ? 'bg-[#D93636]/10 text-[#D93636]'
                      : result.statusMeta.tone === 'orange'
                        ? 'bg-[#FF7900]/15 text-[#FF7900]'
                        : 'bg-neutral-100 text-neutral-700'
                }`}
              >
                {result.statusMeta.labelAr}
              </span>
            </div>

            {result.statusMeta.tone !== 'danger' ? (
              <ol className="relative space-y-6 pr-3">
                {STANDARD_STEPS.map((label, idx) => {
                  const currentStep = result.statusMeta.stepIndex;
                  const isCompleted = idx < currentStep || (idx === 3 && currentStep === 3);
                  const isActive = idx === currentStep && currentStep < 3;
                  const matchingEvent = result.history[idx];

                  return (
                    <li key={label} className="relative flex items-start gap-4">
                      {idx < STANDARD_STEPS.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={`absolute top-7 right-[11px] w-0.5 h-8 ${
                            idx < currentStep ? 'bg-[#16834A]' : 'bg-[#E8E8E8]'
                          }`}
                        />
                      )}
                      <span
                        className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isCompleted
                            ? 'bg-[#16834A] text-white'
                            : isActive
                              ? 'bg-[#FF7900] text-white ring-4 ring-[#FF7900]/20'
                              : 'bg-white border-2 border-[#E8E8E8] text-transparent'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        ) : isActive ? (
                          <Truck className="w-3 h-3" />
                        ) : null}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-bold ${
                            isCompleted || isActive ? 'text-[#171717]' : 'text-neutral-400'
                          }`}
                        >
                          {label}
                        </p>
                        {matchingEvent && (
                          <p className="text-xs text-neutral-500 tabular-nums mt-0.5">
                            {new Date(matchingEvent.createdAt).toLocaleString('ar-EG')}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-neutral-700">{result.statusMeta.descriptionAr}</p>
                {result.history.map((entry, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-xl bg-[#D93636]/5 border border-[#D93636]/20 p-3"
                  >
                    <X className="w-4 h-4 text-[#D93636] shrink-0 mt-0.5" />
                    <div className="text-xs space-y-0.5">
                      <p className="font-bold text-[#171717]">{entry.statusAr}</p>
                      <p className="text-neutral-500 tabular-nums">
                        {new Date(entry.createdAt).toLocaleString('ar-EG')}
                      </p>
                      {entry.rejectionReason && (
                        <p className="text-[#D93636] font-medium">
                          السبب: {entry.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Customer PII Protected Receipt */}
          {result.verifiedCustomer && result.customerSummary ? (
            <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-3 text-sm">
              <h2 className="text-base font-extrabold text-[#171717]">تفاصيل الطلب المؤكدة</h2>
              <div className="flex justify-between">
                <span className="text-neutral-600">اسم العميل</span>
                <span className="font-bold">{result.customerSummary.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">المحافظة</span>
                <span className="font-bold">
                  {result.customerSummary.governorateName}
                  {result.customerSummary.city ? ` - ${result.customerSummary.city}` : ''}
                </span>
              </div>
              <div className="border-t border-[#E8E8E8] pt-2.5 space-y-1.5">
                {result.customerSummary.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-xs sm:text-sm">
                    <span>
                      {item.productName} ({item.propertyLabel}) × {item.quantity}
                    </span>
                    <span className="font-bold tabular-nums">{formatEgp(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#E8E8E8] pt-2.5 flex justify-between font-extrabold">
                <span>الإجمالي</span>
                <span className="text-[#D93636] tabular-nums">
                  {formatEgp(result.customerSummary.total)}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-4 flex items-center gap-3 text-xs sm:text-sm text-neutral-600">
              <Lock className="w-4 h-4 text-[#FF7900] shrink-0" />
              <span>
                لحماية خصوصية العميل، أدخل رقم الهاتف أو آخر 4 أرقام منه في الأعلى لعرض تفاصيل
                المنتجات والفاتورة.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
