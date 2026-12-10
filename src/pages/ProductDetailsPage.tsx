import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Banknote,
  ChevronDown,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Share2,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { PriceDisplay } from '../components/PriceDisplay';
import { useToast } from '../components/Toast';
import { Button, ErrorState, ProductImage } from '../components/ui';
import { useCart } from '../context/CartContext';
import { ClientApiError, fetchProductById } from '../lib/api';
import { AppLink, useRouter } from '../lib/router';
import { cleanSafkaRichText, parseDescriptionBlocks } from '../lib/textSanitizer';
import type { SafkaProduct } from '../types/safka';

const WISHLIST_KEY = 'safka_wishlist_v1';

export function ProductDetailsPage({ productId }: { productId: string }) {
  const { navigate } = useRouter();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<SafkaProduct | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [addedBanner, setAddedBanner] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProductById(productId, true);
      setProduct(data);
      setSelectedImageIdx(0);
      const firstAvail = data.properties.find((p) => p.is_available) || data.properties[0];
      if (firstAvail) setSelectedPropertyId(firstAvail._id);

      try {
        const saved = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]') as string[];
        setWishlisted(Array.isArray(saved) && saved.includes(data._id));
      } catch {
        setWishlisted(false);
      }
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError({ message: err.messageAr, code: err.code });
      } else {
        setError({ message: 'تعذر تحميل تفاصيل المنتج.' });
      }
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const toggleWishlist = () => {
    if (!product) return;
    const next = !wishlisted;
    setWishlisted(next);
    try {
      const saved = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]') as string[];
      const set = new Set(Array.isArray(saved) ? saved : []);
      if (next) set.add(product._id);
      else set.delete(product._id);
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(set)));
      showToast(next ? 'تم حفظ المنتج في المفضلة' : 'تمت إزالة المنتج من المفضلة');
    } catch {
      // ignore storage errors
    }
  };

  const handleShare = async () => {
    if (!product) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('تم نسخ رابط المنتج بنجاح', 'success');
    } catch {
      // ignore clipboard errors
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-6 aspect-square rounded-2xl bg-[#F7F7F7]" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-5 w-24 bg-neutral-200 rounded" />
            <div className="h-8 w-3/4 bg-neutral-200 rounded" />
            <div className="h-10 w-40 bg-neutral-200 rounded" />
            <div className="h-28 w-full bg-neutral-100 rounded-2xl" />
            <div className="h-12 w-full bg-neutral-200 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6">
        <ErrorState
          title="تعذر عرض المنتج"
          message={error?.message || 'المنتج المطلوب غير متاح.'}
          code={error?.code}
          onRetry={loadProduct}
        />
      </div>
    );
  }

  const gallery = product.images.length > 0 ? product.images : product.image ? [product.image] : [];
  const currentImage = gallery[selectedImageIdx] || product.image;

  const selectedProperty =
    product.properties.find((p) => p._id === selectedPropertyId) || product.properties[0];
  const canPurchase =
    product.is_active &&
    product.pricing.suggestedPrice !== null &&
    Boolean(selectedProperty && selectedProperty.is_available);

  const handleAddToCart = () => {
    if (!selectedProperty || !selectedProperty.is_available) return;
    addItem(product, selectedProperty, qty);
    showToast(`تمت إضافة "${product.name}" إلى السلة`, 'success');
    setAddedBanner(true);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => {
      setAddedBanner(false);
    }, 3500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
      {/* Breadcrumb (Desktop) */}
      <nav aria-label="مسار التنقل" className="hidden sm:flex items-center gap-2 text-xs text-neutral-500">
        <AppLink to="/" className="hover:text-[#171717]">
          الرئيسية
        </AppLink>
        <span>/</span>
        <AppLink to="/products" className="hover:text-[#171717]">
          المنتجات
        </AppLink>
        <span>/</span>
        <span className="text-[#171717] font-medium truncate max-w-[240px]">{product.name}</span>
      </nav>

      {/* Main Contiguous PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-20">
          <div className="relative rounded-2xl border border-[#E8E8E8] overflow-hidden bg-[#F7F7F7]">
            <ProductImage
              src={currentImage}
              alt={product.name}
              aspectClass="aspect-square"
              priority
            />

            {/* Floating Wishlist & Share actions */}
            <div className="absolute top-3 right-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={toggleWishlist}
                aria-label={wishlisted ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                className="w-10 h-10 rounded-full bg-white border border-[#E8E8E8] flex items-center justify-center text-[#171717] hover:border-[#FF7900] cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlisted ? 'fill-[#D93636] text-[#D93636]' : 'text-neutral-700'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="مشاركة المنتج"
                className="w-10 h-10 rounded-full bg-white border border-[#E8E8E8] flex items-center justify-center text-neutral-700 hover:border-[#FF7900] cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            {product.pricing.discountBadge && (
              <span className="absolute top-3 left-3 bg-[#D93636] text-white text-xs font-bold px-2.5 py-1 rounded-lg tabular-nums">
                {product.pricing.discountBadge}
              </span>
            )}
          </div>

          {/* Carousel Dots */}
          {gallery.length > 1 && (
            <div className="flex items-center justify-center gap-1.5">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  aria-label={`صورة ${idx + 1}`}
                  aria-current={selectedImageIdx === idx ? 'true' : undefined}
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    selectedImageIdx === idx ? 'w-5 bg-[#FF7900]' : 'w-2 bg-neutral-300'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Thumbnails Strip */}
          {gallery.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`thumb-${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-16 h-16 rounded-xl border overflow-hidden shrink-0 cursor-pointer bg-[#F7F7F7] ${
                    selectedImageIdx === idx
                      ? 'border-[#FF7900] ring-2 ring-[#FF7900]/30'
                      : 'border-[#E8E8E8]'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    className="w-full h-full object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span>{product.category.nameAr}</span>
              {product.barcode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-en tabular-nums" dir="ltr">
                    SKU: {product.barcode}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span
                className={
                  canPurchase ? 'text-[#16834A] font-bold' : 'text-[#D93636] font-bold'
                }
              >
                {canPurchase ? 'متوفر للطلب' : 'غير متوفر حاليًا'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#171717] leading-snug text-balance">
              {product.name}
            </h1>
          </div>

          <PriceDisplay pricing={product.pricing} size="detail" />

          {/* 3-Column Trust Row */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <div className="rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] p-2.5 sm:p-3 text-center space-y-1.5">
              <Banknote className="w-5 h-5 text-[#171717] mx-auto stroke-[1.75]" />
              <p className="text-[10px] sm:text-[11px] font-bold text-[#171717] leading-tight">
                الدفع عند الاستلام
              </p>
            </div>
            <div className="rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] p-2.5 sm:p-3 text-center space-y-1.5">
              <Truck className="w-5 h-5 text-[#171717] mx-auto stroke-[1.75]" />
              <p className="text-[10px] sm:text-[11px] font-bold text-[#171717] leading-tight">
                شحن سريع
              </p>
            </div>
            <div className="rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] p-2.5 sm:p-3 text-center space-y-1.5">
              <RefreshCw className="w-5 h-5 text-[#171717] mx-auto stroke-[1.75]" />
              <p className="text-[10px] sm:text-[11px] font-bold text-[#171717] leading-tight">
                استبدال خلال 14 يوم
              </p>
            </div>
          </div>

          {/* Properties / Variants */}
          {product.properties.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#171717]">المواصفات المتاحة</h2>
                {selectedProperty && (
                  <span className="text-xs text-neutral-600">
                    {selectedProperty.key}: <strong>{selectedProperty.value}</strong>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.properties.map((prop) => {
                  const selected = selectedProperty?._id === prop._id;
                  return (
                    <button
                      key={prop._id}
                      type="button"
                      disabled={!prop.is_available}
                      onClick={() => setSelectedPropertyId(prop._id)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selected
                          ? 'border-[#FF7900] bg-[#FF7900]/10 text-[#171717]'
                          : 'border-[#E8E8E8] bg-white text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      {prop.key ? `${prop.key}: ${prop.value}` : prop.value}
                      {!prop.is_available && ' (غير متاح)'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Desktop CTA */}
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] h-12">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="تقليل الكمية"
                className="w-11 h-full flex items-center justify-center text-[#171717] hover:text-[#FF7900] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-bold tabular-nums text-sm">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(50, q + 1))}
                aria-label="زيادة الكمية"
                className="w-11 h-full flex items-center justify-center text-[#171717] hover:text-[#FF7900] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 hidden sm:block">
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                disabled={!canPurchase}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{canPurchase ? 'أضف إلى السلة' : 'غير متوفر حاليًا'}</span>
              </Button>
            </div>
          </div>

          {addedBanner && (
            <div className="rounded-xl border border-[#16834A]/30 bg-[#16834A]/10 px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-[#16834A]">
                تمت إضافة المنتج إلى السلة بنجاح
              </span>
              <Button size="sm" variant="charcoal" onClick={() => navigate('/cart')}>
                عرض السلة
              </Button>
            </div>
          )}

          {/* Description */}
          {product.description && (() => {
            const blocks = parseDescriptionBlocks(product.description);
            if (blocks.length === 0) return null;
            return (
              <section className="space-y-3 pt-2 border-t border-[#E8E8E8]">
                <h2 className="text-base font-extrabold text-[#171717]">وصف المنتج</h2>
                <div className="space-y-2 text-sm text-neutral-700 leading-relaxed">
                  {blocks.map((block, idx) => {
                    if (block.type === 'heading') {
                      return (
                        <h3
                          key={idx}
                          className="text-sm font-extrabold text-[#171717] pt-2 first:pt-0"
                        >
                          {block.text}
                        </h3>
                      );
                    }
                    if (block.type === 'bullet') {
                      return (
                        <div key={idx} className="flex items-start gap-2 pr-1">
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full bg-[#FF7900] mt-2 shrink-0"
                          />
                          <span>{block.text}</span>
                        </div>
                      );
                    }
                    return <p key={idx}>{block.text}</p>;
                  })}
                </div>
              </section>
            );
          })()}

          {/* Product FAQs */}
          {product.faqs.length > 0 && (
            <section className="space-y-2.5 pt-2 border-t border-[#E8E8E8]">
              <h2 className="text-base font-extrabold text-[#171717]">الأسئلة الشائعة حول المنتج</h2>
              <div className="space-y-2">
                {product.faqs.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  const cleanQuestion = cleanSafkaRichText(faq.question);
                  const cleanAnswer = cleanSafkaRichText(faq.answer);
                  return (
                    <div
                      key={faq._id || idx}
                      className="rounded-xl border border-[#E8E8E8] bg-white overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right text-sm font-bold text-[#171717] cursor-pointer"
                      >
                        <span>{cleanQuestion}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-neutral-500 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-sm text-neutral-600 leading-relaxed whitespace-pre-line border-t border-[#E8E8E8] pt-2.5">
                          {cleanAnswer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Mobile Sticky Add to Cart CTA */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E8E8E8] px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          disabled={!canPurchase}
          onClick={handleAddToCart}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>{canPurchase ? 'أضف إلى السلة' : 'غير متوفر حاليًا'}</span>
        </Button>
      </div>
    </div>
  );
}
