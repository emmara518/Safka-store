import React from 'react';
import { AppLink } from '../lib/router';
import type { SafkaProduct } from '../types/safka';
import { AddToCartButton } from './AddToCartButton';
import { PriceDisplay } from './PriceDisplay';
import { ProductImage } from './ui';

export function ProductCard({ product }: { product: SafkaProduct }) {
  const isAvailable = product.is_active && product.hasAvailableStock;

  return (
    <article className="group rounded-2xl border border-[#E8E8E8] bg-white overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_14px_30px_-16px_rgba(23,23,23,0.16)]">
      <AppLink
        to={`/product/${encodeURIComponent(product._id)}`}
        className="relative block shrink-0 bg-[#F7F7F7]"
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          aspectClass="aspect-square"
          fit="contain"
        />
        {product.pricing.discountBadge && (
          <span className="absolute top-2.5 right-2.5 bg-[#D93636] text-white text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums">
            {product.pricing.discountBadge}
          </span>
        )}
        {!isAvailable && (
          <span className="absolute bottom-2 right-2 bg-[#171717]/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
            غير متاح
          </span>
        )}
      </AppLink>

      <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium min-w-0">
            <span className="text-[#777777] truncate">{product.category.nameAr}</span>
            <span className="text-neutral-300 shrink-0" aria-hidden="true">
              ·
            </span>
            <span
              className={`shrink-0 font-bold ${
                isAvailable ? 'text-[#16834A]' : 'text-[#D93636]'
              }`}
            >
              {isAvailable ? 'متوفر' : 'نفذت الكمية'}
            </span>
          </div>

          <AppLink
            to={`/product/${encodeURIComponent(product._id)}`}
            className="block text-sm sm:text-[15px] font-bold text-[#171717] leading-snug line-clamp-2 min-h-[2.55rem] hover:text-[#FF7900] transition-colors"
          >
            {product.name}
          </AppLink>

          <PriceDisplay pricing={product.pricing} size="card" />
        </div>

        <div className="pt-0.5">
          <AddToCartButton product={product} size="sm" fullWidth />
        </div>
      </div>
    </article>
  );
}
