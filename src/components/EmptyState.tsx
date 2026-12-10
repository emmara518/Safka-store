import React from 'react';
import { Button } from './ui';

export type EmptyStateVariant = 'cart' | 'search' | 'orders' | 'favorites' | 'general';

const EMPTY_ILLUSTRATIONS: Record<EmptyStateVariant, { src: string; isRaster?: boolean }> = {
  cart: { src: '/assets/illustrations/empty-cart.webp', isRaster: true },
  search: { src: '/assets/illustrations/empty-search.svg' },
  orders: { src: '/assets/illustrations/no-orders.svg' },
  favorites: { src: '/assets/illustrations/empty-favorites.svg' },
  general: { src: '/assets/illustrations/empty-search.svg' },
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  variant = 'general',
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: EmptyStateVariant;
}) {
  const visual = EMPTY_ILLUSTRATIONS[variant];

  return (
    <div className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-6 sm:p-8 text-center max-w-md mx-auto my-8">
      <div className="w-28 h-28 rounded-2xl bg-white border border-[#E8E8E8] overflow-hidden flex items-center justify-center mx-auto mb-4">
        <img
          src={visual.src}
          alt=""
          width={112}
          height={112}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className={`w-full h-full ${visual.isRaster ? 'object-contain p-1' : 'object-contain p-2'}`}
        />
      </div>
      <h3 className="text-base font-extrabold text-[#171717] mb-1.5">{title}</h3>
      <p className="text-sm text-neutral-600 mb-5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="primary" size="md">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
