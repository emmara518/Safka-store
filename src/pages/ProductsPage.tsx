import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { FiltersIcon } from '../components/icons/SafkaIcons';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import {
  BottomSheet,
  Button,
  EmptyState,
  ErrorState,
  ProductCardSkeleton,
} from '../components/ui';
import { ClientApiError, fetchProducts, syncProductsCatalogApi } from '../lib/api';
import { useRouter } from '../lib/router';
import type { ProductsListResponse } from '../types/safka';

const SORT_OPTIONS = [
  { value: '', label: 'الافتراضي' },
  { value: 'price_asc', label: 'السعر: من الأقل للأعلى' },
  { value: 'price_desc', label: 'السعر: من الأعلى للأقل' },
];

export function ProductsPage() {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);

  const [page, setPage] = useState(Math.max(1, Number(params.get('page')) || 1));
  const [sort, setSort] = useState(params.get('sort') || '');
  const [category, setCategory] = useState(params.get('category') || 'all');
  const [query, setQuery] = useState(params.get('query') || '');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [data, setData] = useState<ProductsListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);

  // Sync URL query params on Back/Forward navigation
  useEffect(() => {
    const nextParams = new URLSearchParams(search);
    setPage(Math.max(1, Number(nextParams.get('page')) || 1));
    setSort(nextParams.get('sort') || '');
    setCategory(nextParams.get('category') || 'all');
    setQuery(nextParams.get('query') || '');
  }, [search]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts({
        page,
        size: 20,
        query,
        category,
        sort,
        availableOnly,
      });
      setData(res);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError({ message: err.messageAr, code: err.code });
      } else {
        setError({ message: 'تعذر تحميل المنتجات.' });
      }
    } finally {
      setLoading(false);
    }
  }, [page, query, category, sort, availableOnly]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadProducts();
  };

  const resetFilters = () => {
    setCategory('all');
    setSort('');
    setQuery('');
    setAvailableOnly(true);
    setPage(1);
    navigate('/products', { replace: true });
  };

  const handleSyncCatalog = async () => {
    setSyncing(true);
    try {
      await syncProductsCatalogApi();
      setPage(1);
      await loadProducts();
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError({ message: err.messageAr, code: err.code });
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-center sm:text-right">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#171717]">كل المنتجات</h1>
          {data && (
            <div className="flex items-center justify-center sm:justify-start gap-2.5 mt-0.5">
              <p className="text-xs sm:text-sm text-neutral-500 tabular-nums">
                عرض {data.items.length} من إجمالي {data.totalItems} منتج
              </p>
              <button
                type="button"
                onClick={handleSyncCatalog}
                disabled={syncing || loading}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#FF7900] hover:text-[#E66D00] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'جارٍ السحب...' : 'تحديث الكتالوج'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Mobile Sort & Filter Controls */}
        <div className="grid grid-cols-2 md:hidden gap-2.5">
          <div className="relative">
            <ArrowUpDown className="w-4 h-4 text-[#171717] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="ترتيب المنتجات"
              className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-white pr-9 pl-3 text-sm font-bold text-[#171717] focus:outline-none focus:border-[#FF7900]"
            >
              <option value="">ترتيب</option>
              {SORT_OPTIONS.filter((o) => o.value !== '').map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            className="h-11 rounded-xl border border-[#E8E8E8] bg-white px-3 text-sm font-bold text-[#171717] inline-flex items-center justify-center gap-2 hover:border-[#FF7900] transition-colors cursor-pointer"
          >
            <FiltersIcon className="w-4 h-4 text-[#FF7900]" />
            <span>فلترة</span>
          </button>
        </div>
      </div>

      {/* Desktop Filter & Search Bar */}
      <div className="hidden md:flex items-center justify-between gap-4 bg-[#F7F7F7] border border-[#E8E8E8] rounded-2xl p-4">
        <div className="flex-1 max-w-md">
          <SearchBar
            value={query}
            onChange={(val) => {
              setQuery(val);
              setPage(1);
            }}
            onSubmit={handleSearchSubmit}
            onClear={() => setPage(1)}
            placeholder="ابحث بالاسم أو الباركود ..."
            loading={loading}
            className="bg-white"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="التصنيف"
            className="h-11 rounded-xl border border-[#E8E8E8] bg-white px-3 text-sm font-medium text-[#171717]"
          >
            <option value="all">كل التصنيفات</option>
            {data?.categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.nameAr}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 bg-white border border-[#E8E8E8] rounded-xl px-3 h-11">
            <ArrowUpDown className="w-4 h-4 text-neutral-400" />
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="الترتيب"
              className="text-sm font-medium text-[#171717] bg-transparent focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {Array.from({ length: 10 }).map((_, idx) => (
            <ProductCardSkeleton key={idx} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error.message} code={error.code} onRetry={loadProducts} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          variant={query.trim() ? 'search' : 'general'}
          title="لا توجد نتائج مطابقة"
          description="جرّب تغيير كلمات البحث أو إعادة تعيين الفلاتر لعرض المنتجات المتاحة."
          actionLabel="إعادة تعيين الفلاتر"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {data.items.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {/* Real Pagination */}
          {data.pages > 1 && (
            <nav
              aria-label="تصفح الصفحات"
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

      {/* Mobile Filters Bottom Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="تصفية المنتجات"
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="mobile_filter_query" className="block text-sm font-bold text-[#171717]">
              بحث
            </label>
            <input
              id="mobile_filter_query"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث باسم المنتج ..."
              className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3 text-sm focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="mobile_filter_category" className="block text-sm font-bold text-[#171717]">
              التصنيف
            </label>
            <select
              id="mobile_filter_category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#E8E8E8] bg-[#F7F7F7] focus:bg-white focus:border-[#FF7900] px-3 text-sm focus:outline-none"
            >
              <option value="all">كل التصنيفات</option>
              {data?.categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.nameAr}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-[#171717]">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="w-4 h-4 accent-[#FF7900]"
            />
            <span>عرض المنتجات المتاحة للشراء فقط</span>
          </label>

          <div className="flex items-center gap-2 pt-2">
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setPage(1);
                setFilterSheetOpen(false);
                loadProducts();
              }}
            >
              تطبيق الفلترة
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                resetFilters();
                setFilterSheetOpen(false);
              }}
            >
              إعادة ضبط
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
