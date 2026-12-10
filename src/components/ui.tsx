import React, { useState } from 'react';
import { Package } from 'lucide-react';

export { formatEgp, PriceDisplay } from './PriceDisplay';
export { EmptyState } from './EmptyState';
export { ErrorState, ApiErrorState } from './ErrorState';
export { LoadingSkeleton, ProductCardSkeleton } from './LoadingSkeleton';

import { Modal } from './Modal';

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} variant="bottomSheet">
      {children}
    </Modal>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'charcoal' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-bold rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900] focus-visible:ring-offset-2';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#FF7900] text-white hover:bg-[#E66D00] active:bg-[#D46200]',
    charcoal: 'bg-[#171717] text-white hover:bg-[#2B2B2B]',
    secondary: 'bg-[#F7F7F7] text-[#171717] border border-[#E8E8E8] hover:bg-[#EFEFEF]',
    ghost: 'bg-transparent text-[#171717] hover:bg-[#F7F7F7]',
    danger: 'bg-[#D93636] text-white hover:bg-[#B82A2A]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

interface ProductImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  fit?: 'contain' | 'cover';
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-square',
  fit = 'contain',
  priority = false,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} w-full bg-[#F7F7F7] flex flex-col items-center justify-center gap-2 text-neutral-400 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8 stroke-[1.5]" />
        <span className="text-[11px] font-medium text-neutral-500 line-clamp-2 max-w-[140px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full bg-[#F7F7F7] overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailed(true)}
        className={`w-full h-full ${
          fit === 'cover' ? 'object-cover' : 'object-contain p-2'
        } transition-transform duration-300 group-hover:scale-[1.03]`}
      />
    </div>
  );
}
