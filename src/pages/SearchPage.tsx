import React, { useCallback, useEffect, useState } from 'react';
import { AddToCartButton } from '../components/AddToCartButton';
import { PriceDisplay } from '../components/PriceDisplay';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import {
  EmptyState,
  ErrorState,
  ProductCardSkeleton,
  ProductImage,
} from '../components/ui';
import { ClientApiError, fetchProducts } from '../lib/api';
import { AppLink, useRouter } from '../lib/router';
import type { ProductsListResponse } from '../types/safka';

export function SearchPage() {
  const { search, navigate } = useRouter();
  const initialQuery = new URLSearchParams(search).get('q') || '';
  const [inputQuery, setInputQuery] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [data, setData] = useState<ProductsListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(search).get('q') || '';
    setInputQuery(q);
    setActiveQuery(q);
  }, [search]);

  const runSearch = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts({ page: 1, size: 30, query: q });
      setData(res);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError({ message: err.messageAr, code: err.code });
      } else {
        setError({ message: 'حدث خطأ أثناء البحث.' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runSearch(activeQuery);
  }, [activeQuery, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search', { replace: true });
    setActiveQuery(trimmed);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-5">
      <SearchBar
        value={inputQuery}
        onChange={setInputQuery}
        onSubmit={handleSubmit}
        onClear={() => {
          setActiveQuery('');
          navigate('/search', { replace: true });
        }}
        placeholder="ابحث عن منتج بالاسم أو الباركود ..."
        loading={loading}
      />

      {activeQuery && data && !loading && !error && (
        <p className="text-xs sm:text-sm font-bold text-neutral-600 tabular-nums">
          نتائج البحث عن &quot;{activeQuery}&quot; ({data.totalItems} منتج)
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          message={error.message}
          code={error.code}
          onRetry={() => runSearch(activeQuery)}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          variant="search"
          title="لم نجد منتجات مطابقة لبحثك"
          description={
            activeQuery
              ? `لم نعثر على نتائج مطابقة لعبارة "${activeQuery}". جرّب كلمة بحث أقصر أو تصفح كل المنتجات.`
              : 'أدخل اسم المنتج أو تصفح الكتالوج الكامل.'
          }
          actionLabel="تصفح كل المنتجات"
          onAction={() => navigate('/products')}
        />
      ) : (
        <>
          {/* Mobile Horizontal Cards (non-nested interactive layout) */}
          <div className="md:hidden space-y-3">
            {data.items.map((product) => (
              <article
                key={product._id}
                className="flex items-stretch gap-3 rounded-2xl border border-[#E8E8E8] bg-white p-3"
              >
                <AppLink
                  to={`/product/${encodeURIComponent(product._id)}`}
                  className="relative w-24 h-24 rounded-xl bg-[#F7F7F7] overflow-hidden shrink-0"
                >
                  <ProductImage src={product.image} alt={product.name} aspectClass="aspect-square" />
                  {product.pricing.discountBadge && (
                    <span className="absolute top-1.5 right-1.5 bg-[#D93636] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums">
                      {product.pricing.discountBadge}
                    </span>
                  )}
                </AppLink>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs text-neutral-500 truncate">{product.category.nameAr}</p>
                    <AppLink
                      to={`/product/${encodeURIComponent(product._id)}`}
                      className="block text-sm font-bold text-[#171717] line-clamp-2 leading-snug hover:text-[#FF7900]"
                    >
                      {product.name}
                    </AppLink>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <PriceDisplay pricing={product.pricing} size="card" />
                    <AddToCartButton product={product} size="sm" fullWidth={false} />
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Grid */}
          <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {data.items.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
