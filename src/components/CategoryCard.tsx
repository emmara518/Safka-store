import React from 'react';
import { AppLink } from '../lib/router';
import type { LocalCategory } from '../types/safka';
import { CategoryVisual } from './CategoryVisual';

export const FALLBACK_CATEGORIES: Array<LocalCategory & { count: number }> = [
  { slug: 'electronics', nameAr: 'إلكترونيات', nameEn: 'Electronics', iconKey: 'electronics', count: 0 },
  { slug: 'home', nameAr: 'المنزل والمطبخ', nameEn: 'Home & Kitchen', iconKey: 'home', count: 0 },
  { slug: 'beauty', nameAr: 'الجمال والعناية', nameEn: 'Beauty & Care', iconKey: 'beauty', count: 0 },
  { slug: 'fitness', nameAr: 'رياضة ولياقة', nameEn: 'Sports & Fitness', iconKey: 'fitness', count: 0 },
  { slug: 'accessories', nameAr: 'إكسسوارات', nameEn: 'Accessories', iconKey: 'accessories', count: 0 },
  { slug: 'gaming', nameAr: 'ألعاب', nameEn: 'Gaming', iconKey: 'gaming', count: 0 },
  { slug: 'general', nameAr: 'منتجات متنوعة', nameEn: 'General', iconKey: 'general', count: 0 },
];

export function CategoryCard({
  category,
  count,
  variant = 'circle',
  active = false,
  index = 0,
  onClick,
}: {
  category: LocalCategory;
  count?: number;
  variant?: 'circle' | 'tile';
  active?: boolean;
  index?: number;
  onClick?: () => void;
}) {
  if (variant === 'tile') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`group w-full rounded-2xl border p-4 sm:p-5 flex flex-col items-center text-center gap-3 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] ${
          active
            ? 'border-[#FF7900] bg-[#FF7900]/8'
            : 'border-[#E8E8E8] bg-[#F7F7F7] hover:bg-white hover:border-[#FF7900]/60'
        }`}
      >
        <CategoryVisual category={category} size="tile" active={active} index={index} />
        <div className="min-w-0 w-full">
          <h2
            className={`text-sm sm:text-base font-extrabold line-clamp-1 transition-colors ${
              active ? 'text-[#FF7900]' : 'text-[#171717] group-hover:text-[#FF7900]'
            }`}
          >
            {category.nameAr}
          </h2>
          {typeof count === 'number' && (
            <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">{count} منتج</p>
          )}
        </div>
      </button>
    );
  }

  return (
    <AppLink
      to={`/categories?cat=${encodeURIComponent(category.slug)}`}
      className="group flex flex-col items-center text-center gap-1.5 w-[78px] sm:w-auto shrink-0 snap-start transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] rounded-xl py-1"
    >
      <CategoryVisual category={category} size="circle" index={index} />
      <span className="text-[11px] sm:text-sm font-bold text-[#171717] group-hover:text-[#FF7900] transition-colors line-clamp-1 w-full">
        {category.nameAr}
      </span>
    </AppLink>
  );
}
