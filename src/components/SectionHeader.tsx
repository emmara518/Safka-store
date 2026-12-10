import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { AppLink } from '../lib/router';

export function SectionHeader({
  id,
  title,
  subtitle,
  actionTo,
  actionLabel = 'عرض الكل',
}: {
  id?: string;
  title: string;
  subtitle?: string;
  actionTo?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2
          id={id}
          className="text-base sm:text-xl font-extrabold text-[#171717] leading-snug"
        >
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-neutral-500 mt-0.5 line-clamp-1">{subtitle}</p>
        )}
      </div>
      {actionTo && (
        <AppLink
          to={actionTo}
          className="inline-flex items-center gap-0.5 text-xs sm:text-sm font-bold text-[#FF7900] hover:text-[#E66D00] hover:underline whitespace-nowrap shrink-0 py-1"
        >
          <span>{actionLabel}</span>
          <ChevronLeft className="w-4 h-4" />
        </AppLink>
      )}
    </div>
  );
}
