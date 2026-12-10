import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Banknote, Check, ChevronRight, MessageCircle } from 'lucide-react';
import {
  ApiErrorState,
  Button,
  EmptyState,
  formatEgp,
  ProductImage,
} from '../components/ui';
import { useCart } from '../context/CartContext';
import {
  ClientApiError,
  fetchPriceList,
  submitWhatsAppOrderApi,
} from '../lib/api';
import { useRouter } from '../lib/router';
import type { SafkaGovernorate } from '../types/safka';

const EGYPT_PHONE_RX = /^01[0125][0-9]{8}$/;

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { navigate } = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [governorates, setGovernorates] = useState<SafkaGovernorate[]>([]);
  const [loadingGovs, setLoadingGovs] = useState(true);
  const [govError, setGovError] = useState<{ message: string; code?: string } | null>(null);

  const [clientName, setClientName] = useState('');
  const [clientPhone1, setClientPhone1] = useState('');
  const [clientPhone2, setClientPhone2] = useState('');
  const [governorateId, setGovernorateId] = useState('');
  const [city, setCity] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [note, setNote] = useState('');

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  const loadShippingAndConfig = useCallback(async () => {
    setLoadingGovs(true);
    setGovError(null);
    try {
      const govs = await fetchPriceList('', true);
      setGovernorates(govs);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setGovError({ message: err.messageAr, code: err.code });
      } else {
        setGovError({ message: 'تعذر تحميل قائمة أسعار الشحن للمحافظات.' });
      }
    } finally {
      setLoadingGovs(false);
    }
  }, []);

  useEffect(() => {
    loadShippingAndConfig();
  }, [loadShippingAndConfig]);

  const selectedGovernorate = useMemo(
    () => governorates.find((g) => g._id === governorateId) || null,
    [governorates, governorateId]
  );
  const hasNamedCities = useMemo(
    () => Boolean(selectedGovernorate?.cities.some((c) => !/^\d+$/.test(c.nameAr || c.name))),
    [selectedGovernorate]
  );

  const shippingCost = selectedGovernorate ? selectedGovernorate.price : 0;
  const grandTotal = Math.round((subtotal + shippingCost) * 100) / 100;

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8">
        <EmptyState
          variant="cart"
          title="لا توجد منتجات في السلة لإتمام الطلب"
          description="أضف المنتجات المطلوبة أولًا ثم عد إلى صفحة إتمام الطلب."
          actionLabel="تصفح المنتجات"
          onAction={() => navigate('/products')}
        />
      </div>
    );
  }

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (clientName.trim().length < 3) {
      errors.clientName = 'يرجى إدخال الاسم الكامل (3 أحرف على الأقل).';
    }
    const cleanPhone1 = clientPhone1.trim();
    if (!EGYPT_PHONE_RX.test(cleanPhone1)) {
      errors.clientPhone1 = 'أدخل رقم هاتف مصري صحيح يبدأ بـ 01 ومكون من 11 رقمًا.';
    }
    if (clientPhone2.trim() && !EGYPT_PHONE_RX.test(clientPhone2.trim())) {
      errors.clientPhone2 = 'رقم الهاتف الإضافي غير صحيح.';
    }
    if (!governorateId) {
      errors.governorateId = 'يرجى اختيار المحافظة.';
    }
    if (hasNamedCities && !city) {
      errors.city = 'يرجى اختيار المدينة / المركز.';
    }
    if (clientAddress.trim().length < 8) {
      errors.clientAddress = 'يرجى إدخال العنوان بالتفصيل (الشارع، رقم المبنى، علامة مميزة).';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleContinueToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (validateStep1()) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleConfirmOrder = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const confirmation = await submitWhatsAppOrderApi({
        idempotencyKey,
        client_name: clientName.trim(),
        client_phone1: clientPhone1.trim(),
        client_phone2: clientPhone2.trim() || undefined,
        client_address: clientAddress.trim(),
        shipping_governorate: governorateId,
        city: city || undefined,
        note: note.trim() || undefined,
        items: items.map((i) => ({
          product: i.productId,
          property: i.propertyId,
          qty: i.quantity,
          expectedUnitPrice: i.unitPriceSnapshot,
        })),
      });

      try {
        sessionStorage.setItem(
          `safka_order_confirmation_${confirmation.serialNumber}`,
          JSON.stringify(confirmation)
        );
      } catch {
        // ignore session storage errors
      }

      clearCart();
      navigate(`/order-confirmation/${encodeURIComponent(confirmation.serialNumber)}`);
    } catch (err) {
      // Generate a fresh key only when validation failed before order creation
      if (err instanceof ClientApiError && err.status >= 400 && err.status < 500) {
        setIdempotencyKey(createIdempotencyKey());
        setSubmitError(err.messageAr);
      } else if (err instanceof ClientApiError) {
        setSubmitError(err.messageAr);
      } else {
        setSubmitError('تعذر إرسال الطلب حاليًا. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
      <div className="flex items-center justify-center sm:justify-between relative">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717]">
          {step === 1 ? 'إتمام الطلب' : 'مراجعة الطلب'}
        </h1>
        {step === 2 && (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="hidden sm:inline-flex items-center gap-1 text-sm font-bold text-neutral-600 hover:text-[#171717] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>تعديل البيانات</span>
          </button>
        )}
      </div>

      {/* Connected 3-Step Indicator matching Screen 7: البيانات -> مراجعة -> تأكيد */}
      <div className="bg-[#F7F7F7] border border-[#E8E8E8] rounded-2xl px-4 py-3.5">
        <div className="flex items-center justify-between max-w-md mx-auto">
          {[
            { num: 1, label: 'البيانات' },
            { num: 2, label: 'مراجعة' },
            { num: 3, label: 'تأكيد' },
          ].map((s, idx) => {
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <React.Fragment key={s.num}>
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-extrabold tabular-nums flex items-center justify-center ${
                      active || completed
                        ? 'bg-[#FF7900] text-white'
                        : 'bg-white border border-[#E8E8E8] text-neutral-500'
                    }`}
                  >
                    {completed ? <Check className="w-4 h-4" /> : s.num}
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs font-bold ${
                      active ? 'text-[#FF7900]' : completed ? 'text-[#171717]' : 'text-neutral-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < 2 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 -mt-4 rounded-full ${
                      step > s.num ? 'bg-[#FF7900]' : 'bg-[#E8E8E8]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {govError ? (
        <ApiErrorState
          title="تعذر تحميل أسعار الشحن"
          message={govError.message}
          code={govError.code}
          onRetry={loadShippingAndConfig}
        />
      ) : step === 1 ? (
        <form onSubmit={handleContinueToReview} className="space-y-5">
          <div className="rounded-2xl border border-[#E8E8E8] bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#171717]">بيانات العميل والتوصيل</h2>

            <div className="space-y-1.5">
              <label htmlFor="client_name" className="block text-xs sm:text-sm font-bold text-[#171717]">
                الاسم الكامل *
              </label>
              <input
                id="client_name"
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="أدخل اسمك بالكامل"
                className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3.5 text-sm focus:outline-none"
              />
              {formErrors.clientName && (
                <p className="text-xs text-[#D93636] font-medium">{formErrors.clientName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="client_phone1" className="block text-xs sm:text-sm font-bold text-[#171717]">
                  رقم الهاتف *
                </label>
                <input
                  id="client_phone1"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  value={clientPhone1}
                  onChange={(e) => setClientPhone1(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3.5 text-sm text-left tabular-nums focus:outline-none"
                />
                {formErrors.clientPhone1 && (
                  <p className="text-xs text-[#D93636] font-medium">{formErrors.clientPhone1}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="client_phone2" className="block text-xs sm:text-sm font-bold text-[#171717]">
                  رقم هاتف إضافي (اختياري)
                </label>
                <input
                  id="client_phone2"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  value={clientPhone2}
                  onChange={(e) => setClientPhone2(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3.5 text-sm text-left tabular-nums focus:outline-none"
                />
                {formErrors.clientPhone2 && (
                  <p className="text-xs text-[#D93636] font-medium">{formErrors.clientPhone2}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="governorate" className="block text-xs sm:text-sm font-bold text-[#171717]">
                  المحافظة *
                </label>
                <select
                  id="governorate"
                  disabled={loadingGovs}
                  value={governorateId}
                  onChange={(e) => {
                    setGovernorateId(e.target.value);
                    setCity('');
                  }}
                  className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3 text-sm focus:outline-none"
                >
                  <option value="">
                    {loadingGovs ? 'جارٍ تحميل المحافظات...' : 'اختر المحافظة'}
                  </option>
                  {governorates.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.governorateNameAr} ({formatEgp(g.price)})
                    </option>
                  ))}
                </select>
                {formErrors.governorateId && (
                  <p className="text-xs text-[#D93636] font-medium">{formErrors.governorateId}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="city" className="block text-xs sm:text-sm font-bold text-[#171717]">
                  المدينة / المنطقة {hasNamedCities ? '*' : '(اختياري)'}
                </label>
                {hasNamedCities && selectedGovernorate ? (
                  <select
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3 text-sm focus:outline-none"
                  >
                    <option value="">اختر المدينة</option>
                    {selectedGovernorate.cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameAr || c.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="اكتب اسم المدينة أو المركز"
                    className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3.5 text-sm focus:outline-none"
                  />
                )}
                {formErrors.city && (
                  <p className="text-xs text-[#D93636] font-medium">{formErrors.city}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="client_address" className="block text-xs sm:text-sm font-bold text-[#171717]">
                العنوان بالتفصيل *
              </label>
              <textarea
                id="client_address"
                rows={2}
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                placeholder="اسم الشارع، رقم العقار، الدور، وأقرب علامة مميزة"
                className="w-full rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] p-3 text-sm focus:outline-none"
              />
              {formErrors.clientAddress && (
                <p className="text-xs text-[#D93636] font-medium">{formErrors.clientAddress}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="note" className="block text-xs sm:text-sm font-bold text-[#171717]">
                ملاحظات إضافية (اختياري)
              </label>
              <input
                id="note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="مواعيد التوصيل المفضلة أو أي تعليمات للمندوب"
                className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3.5 text-sm focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            متابعة لمراجعة الطلب
          </Button>
        </form>
      ) : (
        <div className="space-y-5">
          {/* Items Review */}
          <div className="rounded-2xl border border-[#E8E8E8] bg-white p-5 space-y-4">
            <h2 className="text-base font-extrabold text-[#171717]">المنتجات المطلوبة</h2>
            <div className="divide-y divide-[#E8E8E8]">
              {items.map((item) => (
                <div
                  key={`${item.productId}:${item.propertyId}`}
                  className="py-3 first:pt-0 last:pb-0 flex items-center gap-3"
                >
                  <div className="w-14 h-14 rounded-xl border border-[#E8E8E8] overflow-hidden shrink-0">
                    <ProductImage src={item.image} alt={item.productName} aspectClass="aspect-square" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#171717] truncate">{item.productName}</p>
                    <p className="text-xs text-neutral-500">
                      {item.propertyLabel} · الكمية: {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-[#171717] tabular-nums">
                    {formatEgp(item.unitPriceSnapshot * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Customer & Shipping Summary */}
          <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-3 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">العميل</span>
              <span className="font-bold text-[#171717]">{clientName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">الهاتف</span>
              <span className="font-bold text-[#171717] tabular-nums" dir="ltr">
                {clientPhone1}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">الوجهة</span>
              <span className="font-bold text-[#171717]">
                {selectedGovernorate?.governorateNameAr}
                {city
                  ? ` - ${
                      selectedGovernorate?.cities.find((c) => c.id === city)?.nameAr || city
                    }`
                  : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">العنوان</span>
              <span className="font-medium text-[#171717] text-left max-w-xs">{clientAddress}</span>
            </div>
            <div className="pt-3 border-t border-[#E8E8E8] space-y-2">
              <div className="flex justify-between">
                <span className="text-neutral-600">إجمالي المنتجات</span>
                <span className="font-bold tabular-nums">{formatEgp(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">تكلفة الشحن</span>
                <span className="font-bold tabular-nums">{formatEgp(shippingCost)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E8E8E8]">
                <span className="font-extrabold text-[#171717]">الإجمالي النهائي</span>
                <span className="text-lg font-extrabold text-[#D93636] tabular-nums">
                  {formatEgp(grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment & WhatsApp Confirmation Method */}
          <div className="rounded-2xl border border-[#FF7900] bg-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Banknote className="w-5 h-5 text-[#FF7900]" />
              <div>
                <p className="text-sm font-extrabold text-[#171717]">
                  الدفع عند الاستلام — إرسال الطلب عبر واتساب
                </p>
                <p className="text-xs text-neutral-500">
                  يتم إرسال تفاصيل طلبك إلى واتساب خدمة العملاء على{' '}
                  <span className="font-en font-semibold text-[#171717]" dir="ltr">
                    01007627721
                  </span>{' '}
                  والدفع نقدًا عند الاستلام
                </p>
              </div>
            </div>
            <span className="w-5 h-5 rounded-full bg-[#FF7900] text-white flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-[#D93636]/30 bg-[#D93636]/10 p-4 flex items-start gap-2.5 text-sm text-[#D93636] font-medium"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Sticky-ready Confirm CTA */}
          <div className="sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 sm:static">
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
              onClick={handleConfirmOrder}
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {submitting
                  ? 'جارٍ التحقق وتجهيز الطلب...'
                  : 'تأكيد الطلب وإرساله عبر واتساب'}
              </span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
