import React from 'react';
import type { ParsedPricing } from '../types/safka';

export function formatEgp(amount: number): string {
  return `${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)} ج.م`;
}

export function PriceDisplay({
  pricing,
  size = 'card',
}: {
  pricing: ParsedPricing;
  size?: 'card' | 'detail';
}) {
  return (
    <div className="min-h-[1.75rem] flex items-baseline">
      {pricing.suggestedPrice !== null ? (
        <span
          className={`tabular-nums font-extrabold text-[#D93636] leading-none ${
            size === 'detail' ? 'text-2xl sm:text-3xl' : 'text-base sm:text-lg'
          }`}
        >
          {formatEgp(pricing.suggestedPrice)}
        </span>
      ) : (
        <span className="text-xs font-medium text-neutral-500">السعر عند الاستفسار</span>
      )}
    </div>
  );
}
