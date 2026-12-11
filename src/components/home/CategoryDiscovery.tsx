import React from 'react';
import { AppLink } from '../../lib/router';
import type { LocalCategory } from '../../types/safka';
import { CategoryVisual } from '../CategoryVisual';
import { SectionHeader } from '../SectionHeader';

interface CategoryWithCount extends LocalCategory {
  count: number;
}

export function CategoryDiscovery({ categories }: { categories: CategoryWithCount[] }) {
  const visible = categories.filter((c) => c.count > 0);
  if (visible.length === 0) return null;

  return (
    <section aria-labelledby="category-discovery-heading" className="space-y-3.5">
      <SectionHeader
        id="category-discovery-heading"
        title="تصفح حسب القسم"
        actionTo="/categories"
        actionLabel="عرض الكل"
      />

      <div className="flex items-start gap-3 overflow-x-auto no-scrollbar snap-x pb-1 sm:grid sm:grid-cols-4 md:grid-cols-7 sm:gap-4 sm:overflow-visible">
        {visible.map((category, idx) => (
          <AppLink
            key={category.slug}
            to={`/categories?cat=${encodeURIComponent(category.slug)}`}
            className="group flex flex-col items-center text-center gap-1.5 w-[78px] sm:w-auto shrink-0 snap-start transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] rounded-xl py-1"
          >
            <CategoryVisual category={category} size="circle" index={idx} />
            <span className="text-xs sm:text-sm font-bold text-[#171717] group-hover:text-[#FF7900] transition-colors line-clamp-1 w-full">
              {category.nameAr}
            </span>
            <span className="text-[11px] text-[#777777] tabular-nums leading-none">
              {category.count} منتج
            </span>
          </AppLink>
        ))}
      </div>
    </section>
  );
}
