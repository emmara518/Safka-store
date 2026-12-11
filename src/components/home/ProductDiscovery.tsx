import React, { useEffect, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { fetchProducts } from '../../lib/api';
import type { LocalCategory, SafkaProduct } from '../../types/safka';
import { ProductCard } from '../ProductCard';
import { SectionHeader } from '../SectionHeader';
import { EmptyState, ProductCardSkeleton } from '../ui';

interface CategoryWithCount extends LocalCategory {
  count: number;
}

interface ProductDiscoveryProps {
  initialProducts: SafkaProduct[];
  categories: CategoryWithCount[];
  featuredProductId?: string;
}

const DISCOVERY_SORTS = [
  { value: '', label: 'الافتراضي' },
  { value: 'price_asc', label: 'الأقل سعرًا' },
  { value: 'price_desc', label: 'الأعلى سعرًا' },
];

export function ProductDiscovery({
  initialProducts,
  categories,
  featuredProductId,
}: ProductDiscoveryProps) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSort, setSelectedSort] = useState('');
  const [filteredItems, setFilteredItems] = useState<SafkaProduct[] | null>(null);
  const [loading, setLoading] = useState(false);

  const isDefaultView = selectedCategory === 'all' && selectedSort === '';

  useEffect(() => {
    if (isDefaultView) {
      setFilteredItems(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetchProducts({
      page: 1,
      size: 16,
      category: selectedCategory,
      sort: selectedSort,
      availableOnly: true,
    })
      .then((res) => {
        if (cancelled) return;
        const items = (res.items || [])
          .filter((item) => item._id !== featuredProductId)
          .slice(0, 12);
        setFilteredItems(items);
      })
      .catch(() => {
        if (cancelled) return;
        setFilteredItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isDefaultView, selectedCategory, selectedSort, featuredProductId]);

  const activeCategories = categories.filter((c) => c.count > 0);
  const visibleProducts = isDefaultView ? initialProducts : (filteredItems ?? initialProducts);

  if (initialProducts.length === 0 && isDefaultView) {
    return null;
  }

  return (
    <section aria-labelledby="discovery-heading" className="space-y-4">
      <SectionHeader
        id="discovery-heading"
        title="اكتشف صفقاتنا"
        subtitle="تشكيلة متجددة من المنتجات الجاهزة للتوصيل"
        actionTo={
          selectedCategory !== 'all'
            ? `/products?category=${encodeURIComponent(selectedCategory)}`
            : '/products'
        }
        actionLabel="عرض الكل"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label="تصفية سريعة حسب التصنيف"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#171717] text-white'
                : 'bg-[#F7F7F7] border border-[#E8E8E8] text-[#171717] hover:border-[#FF7900]'
            }`}
          >
            الكل
          </button>

          {activeCategories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-white'
                    : 'bg-[#F7F7F7] border border-[#E8E8E8] text-[#171717] hover:border-[#FF7900]'
                }`}
              >
                {cat.nameAr}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-[#E8E8E8] bg-white px-3 h-10 shrink-0">
          <ArrowUpDown className="w-4 h-4 text-[#777777]" />
          <select
            value={selectedSort}
            onChange={(e) => setSelectedSort(e.target.value)}
            aria-label="ترتيب الصفقات"
            className="text-xs sm:text-sm font-bold text-[#171717] bg-transparent focus:outline-none cursor-pointer"
          >
            {DISCOVERY_SORTS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <EmptyState
          variant="general"
          title="لا توجد منتجات في هذا التصنيف حاليًا"
          description="اختر تصنيفًا آخر أو اعرض كل المنتجات المتوفرة."
          actionLabel="عرض كل الصفقات"
          onAction={() => {
            setSelectedCategory('all');
            setSelectedSort('');
          }}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {visibleProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
