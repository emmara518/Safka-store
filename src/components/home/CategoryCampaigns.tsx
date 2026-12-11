import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { CategoryCampaign } from '../../lib/merchandising';
import { AppLink } from '../../lib/router';
import { CategoryVisual } from '../CategoryVisual';
import { SectionHeader } from '../SectionHeader';

export function CategoryCampaigns({ campaigns }: { campaigns: CategoryCampaign[] }) {
  if (campaigns.length === 0) return null;

  return (
    <section aria-labelledby="category-campaigns-heading" className="space-y-4">
      <SectionHeader
        id="category-campaigns-heading"
        title="مجموعات مختارة لك"
        subtitle="تصفح الأقسام الأكثر تنوعًا في متجر الصفقة"
        actionTo="/categories"
        actionLabel="كل الأقسام"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {campaigns.map((campaign, idx) => (
          <AppLink
            key={campaign.slug}
            to={`/categories?cat=${encodeURIComponent(campaign.slug)}`}
            className="group rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] hover:bg-white hover:border-[#FF7900]/60 p-4 sm:p-5 flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(23,23,23,0.18)]"
          >
            <div className="flex-1 min-w-0 space-y-2 text-right">
              <p className="text-[11px] font-bold text-[#777777] tabular-nums">
                {campaign.category.nameAr} · {campaign.productCount} منتج متاح
              </p>
              <h3 className="text-base sm:text-lg font-extrabold text-[#171717] group-hover:text-[#FF7900] transition-colors">
                {campaign.titleAr}
              </h3>
              <p className="text-xs sm:text-sm text-[#777777] leading-relaxed line-clamp-2">
                {campaign.copyAr}
              </p>
              <span className="inline-flex items-center gap-1.5 pt-1 text-xs sm:text-sm font-bold text-[#FF7900]">
                <span>تصفح القسم</span>
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
              </span>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              {campaign.spotlightProduct?.image ? (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white border border-[#E8E8E8] overflow-hidden p-2 flex items-center justify-center">
                  <img
                    src={campaign.spotlightProduct.image}
                    alt={campaign.spotlightProduct.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              ) : (
                <CategoryVisual category={campaign.category} size="tile" index={idx} />
              )}
            </div>
          </AppLink>
        ))}
      </div>
    </section>
  );
}
