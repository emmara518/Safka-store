import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CategoryCard, FALLBACK_CATEGORIES } from '../components/CategoryCard';
import { ProductCard } from '../components/ProductCard';
import { Button, EmptyState, ErrorState, ProductCardSkeleton } from '../components/ui';
import { ClientApiError, fetchProducts } from '../lib/api';
import { useRouter } from '../lib/router';
import type { ProductsListResponse } from '../types/safka';

export function CategoriesPage() {
  const { search, navigate } = useRouter();
  const initialCat = new URLSearchParams(search).get('cat') || 'all';
  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  useEffect(() => {
    const nextCat = new URLSearchParams(search).get('cat') || 'all';
    setSelectedCat(nextCat);
    setPage(1);
  }, [search]);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts({ page, size: 24, category: selectedCat });
      setData(res);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError({ message: err.messageAr, code: err.code });
      } else {
        setError({ message: 'تعذر تحميل التصنيفات.' });
      }
    } finally {
      setLoading(false);
    }
  }, [selectedCat, page]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleSelectCategory = (slug: string) => {
    setSelectedCat(slug);
    setPage(1);
    navigate(slug === 'all' ? '/categories' : `/categories?cat=${encodeURIComponent(slug)}`, {
      replace: true,
    });
  };

  const categories = data?.categories?.length ? data.categories : FALLBACK_CATEGORIES;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-8">
      <div className="space-y-1 text-center sm:text-right">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717]">التصنيفات</h1>
        <p className="text-xs sm:text-sm text-neutral-500">
          تصفح المنتجات حسب التصنيف مع عرض عدد المنتجات المتاحة في كل قسم
        </p>
      </div>

      {error ? (
        <ErrorState message={error.message} code={error.code} onRetry={loadCatalog} />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {categories.map((cat, idx) => {
              const active = selectedCat === cat.slug;
              return (
                <CategoryCard
                  key={cat.slug}
                  category={cat}
                  count={loading ? undefined : cat.count}
                  variant="tile"
                  active={active}
                  index={idx}
                  onClick={() => handleSelectCategory(active ? 'all' : cat.slug)}
                />
              );
            })}
          </div>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#171717]">
                {selectedCat === 'all'
                  ? 'جميع المنتجات المصنفة'
                  : categories.find((c) => c.slug === selectedCat)?.nameAr || 'المنتجات'}
              </h2>
              {selectedCat !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleSelectCategory('all')}
                  className="text-xs font-bold text-[#FF7900] hover:underline cursor-pointer"
                >
                  عرض كل التصنيفات
                </button>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <ProductCardSkeleton key={idx} />
                ))}
              </div>
            ) : !data || data.items.length === 0 ? (
              <EmptyState
                variant="general"
                title="لا توجد منتجات في هذا التصنيف حاليًا"
                description="يمكنك تصفح باقي التصنيفات أو عرض جميع المنتجات المتاحة."
                actionLabel="عرض كل المنتجات"
                onAction={() => handleSelectCategory('all')}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                  {data.items.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
                {data.pages > 1 && (
                  <nav
                    aria-label="تصفح منتجات التصنيف"
                    className="flex items-center justify-center gap-2 pt-4"
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>السابق</span>
                    </Button>
                    <span className="px-4 text-sm font-bold text-[#171717] tabular-nums">
                      صفحة {data.currentPage} من {data.pages}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page >= data.pages}
                      onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                    >
                      <span>التالي</span>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                  </nav>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
