import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from './ui';

export function ErrorState({
  title = 'تعذر تحميل المنتجات من صفقة',
  message,
  code,
  variant = 'error',
  onRetry,
}: {
  title?: string;
  message: string;
  code?: string;
  variant?: 'error' | 'offline';
  onRetry?: () => void;
}) {
  const isOffline = variant === 'offline' || code === 'SAFKA_NETWORK_ERROR' || code === 'SAFKA_TIMEOUT';
  const illustrationSrc = isOffline
    ? '/assets/illustrations/offline.svg'
    : '/assets/illustrations/error.svg';

  return (
    <div
      className="rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-6 sm:p-8 text-center max-w-xl mx-auto my-6"
      role="alert"
    >
      <div className="w-24 h-24 rounded-2xl bg-white border border-[#E8E8E8] flex items-center justify-center mx-auto mb-4 overflow-hidden">
        <img
          src={illustrationSrc}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain p-2"
        />
      </div>
      <h2 className="text-lg font-extrabold text-[#171717] mb-2">{title}</h2>
      <p className="text-sm text-neutral-600 leading-relaxed mb-4">{message}</p>
      {code === 'SAFKA_API_KEY_MISSING' && (
        <p className="text-xs text-neutral-500 bg-white border border-[#E8E8E8] rounded-xl p-3 mb-4 leading-relaxed">
          تنويه للمشغّل: هذه الواجهة لا تعرض أي منتجات وهمية. بمجرد ضبط{' '}
          <span className="font-en font-semibold text-[#171717]">SAFKA_API_KEY</span> في بيئة
          الخادم، ستظهر المنتجات والأسعار الحقيقية مباشرة من منصة صفقة.
        </p>
      )}
      {onRetry && (
        <Button onClick={onRetry} variant="primary" size="md">
          <RefreshCw className="w-4 h-4" />
          <span>إعادة المحاولة</span>
        </Button>
      )}
    </div>
  );
}

export const ApiErrorState = ErrorState;
