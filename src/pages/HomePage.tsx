import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HeroBanner } from '../components/HeroCarousel';
import { SmartSearch } from '../components/SmartSearch';
import { CategoryCampaigns } from '../components/home/CategoryCampaigns';
import { CategoryDiscovery } from '../components/home/CategoryDiscovery';
import { FeaturedDeal } from '../components/home/FeaturedDeal';
import { ProductDiscovery } from '../components/home/ProductDiscovery';
import { TrustSection } from '../components/home/TrustSection';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui';
import { ClientApiError, fetchProducts } from '../lib/api';
import { buildHomepageMerchandising } from '../lib/merchandising';
import type { ProductsListResponse } from '../types/safka';

export function HomePage() {
  const [data, setData] = useState<ProductsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  const loadHomeCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts({ page: 1, size: 48, availableOnly: true });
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

  const merchandising = useMemo(
    () => buildHomepageMerchandising(data?.items || [], data?.categories || [], 12),
    [data]
  );

  const categories = data?.categories || [];

  return (
    <div>
      {/* Mobile SmartSearch integrated below compact header */}
      <div className="lg:hidden px-4 py-2.5 bg-white border-b border-[#E8E8E8]">
        <SmartSearch compact placeholder="ابحث عن منتج أو عرض ..." />
      </div>

      {/* Layered Cutout Motion Hero Banner */}
      <HeroBanner />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-10 space-y-10 sm:space-y-14">
        {loading ? (
          <div className="space-y-8" aria-busy="true">
            <div className="flex gap-3 overflow-hidden">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="w-20 shrink-0 flex flex-col items-center gap-2">
                  <div className="w-16 h-16 rounded-full bg-neutral-200 animate-pulse" />
                  <div className="w-14 h-3 rounded bg-neutral-200 animate-pulse" />
                </div>
              ))}
            </div>
            <div className="h-64 rounded-3xl bg-neutral-100 animate-pulse" />
            <LoadingSkeleton count={8} />
          </div>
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
          <>
            <CategoryDiscovery categories={categories} />
            <FeaturedDeal product={merchandising.featuredDeal} />
            <ProductDiscovery
              initialProducts={merchandising.discoveryProducts}
              categories={categories}
              featuredProductId={merchandising.featuredDeal?._id}
            />
            <CategoryCampaigns campaigns={merchandising.categoryCampaigns} />
            <TrustSection />
          </>
        )}
      </div>
    </div>
  );
}
