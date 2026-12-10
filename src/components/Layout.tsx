import React from 'react';
import { AppLink } from '../lib/router';
import { BottomNavigation } from './BottomNavigation';
import { CartDrawer } from './CartDrawer';
import { Header, POLICY_LINKS, PRIMARY_NAV } from './Header';
import { SafkaLogo } from './SafkaLogo';

export function Layout({
  children,
  hideMobileBottomNav = false,
}: {
  children: React.ReactNode;
  hideMobileBottomNav?: boolean;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#171717]">
      <Header />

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

      {/* Footer */}
      <footer className="bg-[#171717] text-white mt-12 border-t border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <SafkaLogo variant="light" compact />
            <p className="text-sm text-neutral-400 leading-relaxed">
              متجر الصفقة الإلكتروني للتسوق الذكي بأسعار واضحة وتوصيل سريع والدفع عند الاستلام
              في جميع محافظات مصر.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-3">التسوق السريع</h3>
            <ul className="space-y-2 text-sm text-neutral-400">
              {PRIMARY_NAV.map((item) => (
                <li key={item.to}>
                  <AppLink to={item.to} className="hover:text-[#FF7900] transition-colors">
                    {item.label}
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-3">الصفحات الإضافية</h3>
            <ul className="space-y-2 text-sm text-neutral-400">
              {POLICY_LINKS.map((item) => (
                <li key={item.to}>
                  <AppLink to={item.to} className="hover:text-[#FF7900] transition-colors">
                    {item.label}
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">طرق الدفع والشحن</h3>
            <p className="text-sm text-neutral-400 leading-relaxed">
              الدفع نقدًا عند الاستلام بعد المعاينة، مع شحن لمختلف المحافظات وتتبع مباشر لحالة
              الطلب برقم الطلب التسلسلي.
            </p>
          </div>
        </div>
        <div className="border-t border-neutral-800 py-4 px-4 sm:px-6 text-center text-xs text-neutral-500">
          جميع الحقوق محفوظة © {new Date().getFullYear()} الصفقة | SAFKA
        </div>
      </footer>
    </div>
  );
}
