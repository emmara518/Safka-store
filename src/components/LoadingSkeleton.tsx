import React from 'react';

export function LoadingSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E8E8E8] bg-white overflow-hidden animate-pulse">
      <div className="aspect-square w-full bg-[#F7F7F7]" />
      <div className="p-3 sm:p-4 space-y-2.5">
        <div className="h-3 w-16 bg-neutral-200 rounded" />
        <div className="h-4 w-full bg-neutral-200 rounded" />
        <div className="h-4 w-3/4 bg-neutral-200 rounded" />
        <div className="h-5 w-24 bg-neutral-200 rounded pt-1" />
        <div className="h-10 w-full bg-neutral-100 rounded-xl" />
      </div>
    </div>
  );
}
