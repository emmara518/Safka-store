import React, { useState } from 'react';
import { Package } from 'lucide-react';
import type { LocalCategory } from '../types/safka';

const CATEGORY_VISUAL_ASSETS: Record<string, string> = {
  electronics: '/assets/categories/electronics.webp',
  home: '/assets/categories/home-kitchen.webp',
  beauty: '/assets/categories/beauty-care.webp',
  fitness: '/assets/categories/sports-fitness.webp',
  accessories: '/assets/categories/accessories.webp',
  gaming: '/assets/categories/gaming.webp',
  general: '/assets/categories/general.webp',
};

const STAGGER_DELAY_CLASSES = [
  'safka-cat-delay-0',
  'safka-cat-delay-1',
  'safka-cat-delay-2',
  'safka-cat-delay-3',
  'safka-cat-delay-4',
  'safka-cat-delay-5',
  'safka-cat-delay-6',
];

export function CategoryVisual({
  category,
  size = 'circle',
  active = false,
  index = 0,
}: {
  category: LocalCategory;
  size?: 'circle' | 'tile';
  active?: boolean;
  index?: number;
}) {
  const [failed, setFailed] = useState(false);
  const assetPath = CATEGORY_VISUAL_ASSETS[category.slug];
  const delayClass = STAGGER_DELAY_CLASSES[index % STAGGER_DELAY_CLASSES.length];

  const containerShape =
    size === 'circle'
      ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-full'
      : 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl';

  const frameStateClass = active
    ? 'border-[#FF7900] ring-2 ring-[#FF7900]/35 shadow-[0_8px_20px_-6px_rgba(255,121,0,0.45)]'
    : 'border-[#E8E8E8] group-hover:border-[#FF7900] group-hover:ring-2 group-hover:ring-[#FF7900]/25 group-hover:shadow-[0_8px_18px_-6px_rgba(255,121,0,0.32)]';

  return (
    <span
      className={`relative ${containerShape} bg-[#F7F7F7] border ${frameStateClass} overflow-hidden flex items-center justify-center shrink-0 transition-all duration-300`}
    >
      {/* Subtle Brand Orange Ambient Glow Ring Matching Hero Lighting */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-radial from-[#FF7900]/15 via-transparent to-transparent transition-opacity duration-300 ${
          active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      />

      {assetPath && !failed ? (
        <img
          src={assetPath}
          alt={category.nameAr}
          width={80}
          height={80}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`safka-cat-icon-motion ${delayClass} relative z-10 w-full h-full object-cover transition-transform duration-300`}
        />
      ) : (
        <Package
          className={`safka-cat-icon-motion ${delayClass} relative z-10 w-7 h-7 text-[#FF7900]`}
          strokeWidth={1.85}
        />
      )}

      {/* Hover Diagonal Sheen Sweep */}
      <span
        aria-hidden="true"
        className="safka-cat-sheen pointer-events-none absolute inset-y-0 w-1/2 z-20"
      />
    </span>
  );
}
