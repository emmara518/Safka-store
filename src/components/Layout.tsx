import React from 'react';
import { BottomNavigation } from './BottomNavigation';
import { BrandFooter } from './BrandFooter';
import { BrandHeader } from './BrandHeader';
import { CartDrawer } from './CartDrawer';

export function Layout({
  children,
  hideMobileBottomNav = false,
}: {
  children: React.ReactNode;
  hideMobileBottomNav?: boolean;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#171717]">
      <BrandHeader />

      {/* Main Content with bottom safe-area + nav clearance */}
      <main
        className={`flex-1 ${
          hideMobileBottomNav
            ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10'
            : 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-10'
        }`}
      >
        {children}
      </main>

      {!hideMobileBottomNav && <BottomNavigation />}
      <CartDrawer />
      <BrandFooter />
    </div>
  );
}
