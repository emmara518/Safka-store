import React, { useEffect, useRef, useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { AppLink } from '../lib/router';
import type { SafkaProduct } from '../types/safka';
import { useToast } from './Toast';

export function AddToCartButton({
  product,
  size = 'sm',
  fullWidth = true,
}: {
  product: SafkaProduct;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}) {
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const availableProps = product.properties.filter((p) => p.is_available);
  const firstAvailableProperty = availableProps[0] || product.properties[0];
  const hasMultipleOptions = availableProps.length > 1;
  const canQuickAdd =
    product.is_active &&
    product.hasAvailableStock &&
    product.pricing.suggestedPrice !== null &&
    Boolean(firstAvailableProperty?.is_available) &&
    !hasMultipleOptions;

  if (!product.is_active || !product.hasAvailableStock) {
    return (
      <span
        className={`min-h-[40px] ${
          fullWidth ? 'w-full' : ''
        } inline-flex items-center justify-center rounded-xl bg-[#F7F7F7] border border-[#E8E8E8] text-xs font-bold text-neutral-400 px-3 cursor-not-allowed`}
      >
        غير متوفر حاليًا
      </span>
    );
  }

  if (!canQuickAdd) {
    return (
      <AppLink
        to={`/product/${encodeURIComponent(product._id)}`}
        className={`min-h-[40px] ${
          fullWidth ? 'w-full' : ''
        } inline-flex items-center justify-center rounded-xl bg-[#F7F7F7] border border-[#E8E8E8] text-xs font-bold text-[#171717] hover:bg-[#171717] hover:text-white transition-colors px-3 whitespace-nowrap`}
      >
        {hasMultipleOptions ? 'اختر المواصفات' : 'عرض التفاصيل'}
      </AppLink>
    );
  }

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstAvailableProperty) return;
    addItem(product, firstAvailableProperty, 1);
    showToast(`تمت إضافة "${product.name}" إلى السلة`, 'success');
    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 1400);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`${size === 'md' ? 'min-h-[44px] text-sm' : 'min-h-[40px] text-xs'} ${
        fullWidth ? 'w-full' : ''
      } inline-flex items-center justify-center gap-1.5 rounded-xl font-bold px-3 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] ${
        justAdded
          ? 'bg-[#16834A] text-white border border-[#16834A]'
          : 'bg-[#F7F7F7] text-[#171717] border border-[#E8E8E8] hover:bg-[#FF7900] hover:text-white hover:border-[#FF7900]'
      }`}
    >
      {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
      <span>{justAdded ? 'تمت الإضافة' : 'أضف للسلة'}</span>
    </button>
  );
}
