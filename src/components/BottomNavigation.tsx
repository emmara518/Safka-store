import React from 'react';
import { Grid, Home, ShoppingBag, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { AppLink, useRouter } from '../lib/router';

export function BottomNavigation() {
  const { pathname } = useRouter();
  const { totalCount } = useCart();

  const isHome = pathname === '/' || pathname === '';
  const isProducts =
    pathname.startsWith('/products') ||
    pathname.startsWith('/categories') ||
    pathname.startsWith('/search');
  const isCart = pathname === '/cart';
  const isTrack = pathname.startsWith('/track');

  return (
    <nav
      aria-label="التنقل السريع"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E8E8E8] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="h-14 grid grid-cols-4">
        <AppLink
          to="/"
          ariaCurrent={isHome ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            isHome ? 'text-[#FF7900] font-extrabold' : 'text-neutral-600 font-medium'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>الرئيسية</span>
        </AppLink>

        <AppLink
          to="/products"
          ariaCurrent={isProducts ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            isProducts ? 'text-[#FF7900] font-extrabold' : 'text-neutral-600 font-medium'
          }`}
        >
          <Grid className="w-5 h-5" />
          <span>المنتجات</span>
        </AppLink>

        <AppLink
          to="/cart"
          ariaCurrent={isCart ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            isCart ? 'text-[#FF7900] font-extrabold' : 'text-neutral-600 font-medium'
          }`}
        >
          <span className="relative">
            <ShoppingBag className="w-5 h-5" />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -left-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF7900] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                {totalCount}
              </span>
            )}
          </span>
          <span>السلة</span>
        </AppLink>

        <AppLink
          to="/track"
          ariaCurrent={isTrack ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
            isTrack ? 'text-[#FF7900] font-extrabold' : 'text-neutral-600 font-medium'
          }`}
        >
          <Truck className="w-5 h-5" />
          <span>تتبع الطلب</span>
        </AppLink>
      </div>
    </nav>
  );
}
