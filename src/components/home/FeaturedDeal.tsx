import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppLink } from '../../lib/router';
import { cleanSafkaRichText } from '../../lib/textSanitizer';
import type { SafkaProduct } from '../../types/safka';
import { AddToCartButton } from '../AddToCartButton';
import { PriceDisplay } from '../PriceDisplay';
import { SectionHeader } from '../SectionHeader';
import { ProductImage } from '../ui';

export function FeaturedDeal({ product }: { product: SafkaProduct | null }) {
  if (!product) return null;

  const excerpt = cleanSafkaRichText(product.description || '').split('\n')[0] || '';

  return (
    <section aria-labelledby="featured-deal-heading" className="space-y-3.5">
      <SectionHeader
        id="featured-deal-heading"
        title="صفقة تستحق الانتباه"
        subtitle="منتج مختار من الكتالوج بقيمة واضحة وجاهز للشحن"
      />

      <article className="group rounded-3xl border border-[#E8E8E8] bg-[#F7F7F7] p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-center">
          <AppLink
            to={`/product/${encodeURIComponent(product._id)}`}
            className="md:col-span-6 lg:col-span-5 relative block rounded-2xl bg-white border border-[#E8E8E8] overflow-hidden"
          >
            <ProductImage
              src={product.image}
              alt={product.name}
              aspectClass="aspect-square sm:aspect-[4/3]"
              fit="contain"
              className="bg-white"
            />
            {product.pricing.discountBadge && (
              <span className="absolute top-3 right-3 bg-[#D93636] text-white text-xs font-extrabold px-2.5 py-1 rounded-lg tabular-nums">
                {product.pricing.discountBadge}
              </span>
            )}
          </AppLink>

          <div className="md:col-span-6 lg:col-span-7 flex flex-col justify-between gap-4 sm:gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="text-[#FF7900]">عرض اليوم المميز</span>
                <span className="text-neutral-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#777777]">{product.category.nameAr}</span>
                <span className="text-neutral-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#16834A]">متوفر للشحن</span>
              </div>

              <AppLink
                to={`/product/${encodeURIComponent(product._id)}`}
                className="block text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold text-[#171717] leading-snug hover:text-[#FF7900] transition-colors"
              >
                {product.name}
              </AppLink>

              {excerpt && (
                <p className="text-sm text-[#777777] leading-relaxed line-clamp-2 max-w-2xl">
                  {excerpt}
                </p>
              )}
            </div>

            <div className="pt-1">
              <PriceDisplay pricing={product.pricing} size="detail" />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:max-w-md">
              <div className="flex-1">
                <AddToCartButton product={product} size="md" fullWidth />
              </div>
              <AppLink
                to={`/product/${encodeURIComponent(product._id)}`}
                className="min-h-[44px] px-5 rounded-xl bg-white border border-[#E8E8E8] hover:border-[#171717] text-sm font-bold text-[#171717] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>تفاصيل المنتج</span>
                <ArrowLeft className="w-4 h-4" />
              </AppLink>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
