import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Banknote, RefreshCw, Truck } from 'lucide-react';
import { CategoryCard, FALLBACK_CATEGORIES } from '../components/CategoryCard';
import { HeroBanner } from '../components/HeroCarousel';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { SectionHeader } from '../components/SectionHeader';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../components/ui';
import { ClientApiError, fetchProducts } from '../lib/api';
import { useRouter } from '../lib/router';
import type { ProductsListResponse, SafkaProduct } from '../types/safka';

function partitionHomeSections(items: SafkaProduct[]) {
  const usedIds = new Set<string>();

  const takeUnique = (candidates: SafkaProduct[], limit: number): SafkaProduct[] => {
    const picked: SafkaProduct[] = [];
    for (const item of candidates) {
      if (picked.length >= limit) break;
      if (usedIds.has(item._id)) continue;
      usedIds.add(item._id);
      picked.push(item);
    }
    return picked;
  };

  // Prioritize items with an explicit discount badge or clear suggested price for Daily Deals
  const dealsPool = [...items].sort((a, b) => {
    const aScore = (a.pricing.discountBadge ? 2 : 0) + (a.pricing.suggestedPrice !== null ? 1 : 0);
    const bScore = (b.pricing.discountBadge ? 2 : 0) + (b.pricing.suggestedPrice !== null ? 1 : 0);
    return bScore - aScore;
  });

  const dailyDeals = takeUnique(dealsPool, 5);
  const featuredProducts = takeUnique(items, 5);
  const latestProducts = takeUnique(items, 10);
  const popularProducts = takeUnique(items, 10);

  return { dailyDeals, featuredProducts, latestProducts, popularProducts };
}

export function HomePage() {
  const { navigate } = useRouter();
  const [data, setData] = useState<ProductsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const loadHomeCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts({ page: 1, size: 32, availableOnly: true });
      setData(res);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError({ message: err.messageAr, code: err.code });
      } else {
        setError({ message: 'حدث خطأ أثناء تحميل المنتجات.' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeCatalog();
  }, [loadHomeCatalog]);

  const handleMobileSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/products');
  };

  const sections = useMemo(
    () => partitionHomeSections(data?.items || []),
    [data]
  );

  const categories = data?.categories?.length ? data.categories : FALLBACK_CATEGORIES;

  return (
    <div>
      {/* Mobile Top Search Bar */}
      <div className="lg:hidden px-4 py-2.5 bg-white">
        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          onSubmit={handleMobileSearch}
          placeholder="ابحث عن منتج ..."
        />
      </div>

      {/* Full-Bleed Brand Hero Banner (no outer frame or border) */}
      <HeroBanner />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6 sm:space-y-9">
        {/* Horizontal RTL Mobile Strip / Desktop Grid of Store Categories */}
      <section aria-labelledby="categories-heading" className="space-y-3">
        <SectionHeader
          id="categories-heading"
          title="التصنيفات"
          actionTo="/categories"
          actionLabel="عرض الكل"
        />

        <div className="flex items-start gap-2.5 overflow-x-auto no-scrollbar snap-x pb-1 sm:grid sm:grid-cols-6 lg:grid-cols-7 sm:gap-3.5 sm:overflow-visible">
          {categories.map((cat, idx) => (
            <CategoryCard key={cat.slug} category={cat} variant="circle" index={idx} />
          ))}
        </div>
      </section>

      {/* Live Catalog Sections */}
      {loading ? (
        <section className="space-y-4">
          <div className="h-6 w-40 bg-neutral-200 rounded-lg animate-pulse" />
          <LoadingSkeleton count={10} />
        </section>
      ) : error ? (
        <ErrorState
          message={error.message}
          code={error.code}
          onRetry={loadHomeCatalog}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          variant="general"
          title="لا توجد منتجات متاحة حاليًا"
          description="لم يعثر الخادم على منتجات متاحة للشراء في الوقت الحالي."
          actionLabel="تحديث القائمة"
          onAction={loadHomeCatalog}
        />
      ) : (
        <div className="space-y-7 sm:space-y-10">
          {/* 1. عروض اليوم */}
          {sections.dailyDeals.length > 0 && (
            <section aria-labelledby="deals-heading" className="space-y-3.5">
              <SectionHeader
                id="deals-heading"
                title="عروض اليوم"
                subtitle="اختيارات يومية بأسعار واضحة وجاهزة للطلب"
                actionTo="/products"
              />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {sections.dailyDeals.map((product) => (
                  <ProductCard key={`deal-${product._id}`} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* 2. المنتجات المميزة */}
          {sections.featuredProducts.length > 0 && (
            <section aria-labelledby="featured-heading" className="space-y-3.5">
              <SectionHeader
                id="featured-heading"
                title="المنتجات المميزة"
                actionTo="/products"
              />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {sections.featuredProducts.map((product) => (
                  <ProductCard key={`featured-${product._id}`} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* 3. أحدث المنتجات */}
          {sections.latestProducts.length > 0 && (
            <section aria-labelledby="latest-heading" className="space-y-3.5">
              <SectionHeader
                id="latest-heading"
                title="أحدث المنتجات"
                actionTo="/products"
                actionLabel="عرض المزيد"
              />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {sections.latestProducts.map((product) => (
                  <ProductCard key={`latest-${product._id}`} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* 4. الأكثر طلبًا */}
          {sections.popularProducts.length > 0 && (
            <section aria-labelledby="popular-heading" className="space-y-3.5">
              <SectionHeader
                id="popular-heading"
                title="الأكثر طلبًا"
                actionTo="/products"
                actionLabel="تصفح كل الكتالوج"
              />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {sections.popularProducts.map((product) => (
                  <ProductCard key={`popular-${product._id}`} product={product} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Why SAFKA */}
      <section aria-labelledby="why-safka-heading" className="space-y-3.5 pt-2">
        <SectionHeader id="why-safka-heading" title="لماذا الصفقة | SAFKA؟" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-2">
            <Banknote className="w-6 h-6 text-[#FF7900]" />
            <h3 className="text-sm sm:text-base font-extrabold text-[#171717]">الدفع عند الاستلام</h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              اطلب بثقة وادفع نقدًا لمندوب التوصيل عند استلام شحنتك والتأكد منها.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-2">
            <Truck className="w-6 h-6 text-[#FF7900]" />
            <h3 className="text-sm sm:text-base font-extrabold text-[#171717]">شحن لمحافظات مصر</h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              أسعار شحن محددة وواضحة لكل محافظة مع إمكانية تتبع حالة الطلب بسهولة.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-5 space-y-2">
            <RefreshCw className="w-6 h-6 text-[#FF7900]" />
            <h3 className="text-sm sm:text-base font-extrabold text-[#171717]">استبدال خلال 14 يوم</h3>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              سياسة واضحة للاستبدال والاسترجاع وفق ضوابط الجودة ورضا العملاء.
            </p>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
