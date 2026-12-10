import React, { useEffect, useState } from 'react';
import { ChevronLeft, Menu, ShoppingCart, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { AppLink, useRouter } from '../lib/router';
import { SafkaLogo } from './SafkaLogo';
import { SearchBar } from './SearchBar';

export const PRIMARY_NAV = [
  { to: '/', label: 'الرئيسية' },
  { to: '/products', label: 'كل المنتجات' },
  { to: '/categories', label: 'التصنيفات' },
  { to: '/track', label: 'تتبع الطلب' },
  { to: '/about', label: 'من نحن' },
];

export const POLICY_LINKS = [
  { to: '/about', label: 'من نحن' },
  { to: '/shipping-policy', label: 'سياسة الشحن' },
  { to: '/returns-policy', label: 'الاستبدال والاسترجاع' },
  { to: '/faq', label: 'الأسئلة الشائعة' },
  { to: '/privacy', label: 'سياسة الخصوصية' },
  { to: '/terms', label: 'الشروط والأحكام' },
  { to: '/contact', label: 'تواصل معنا' },
];

export function Header() {
  const { pathname, navigate } = useRouter();
  const { totalCount, openDrawer } = useCart();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isHome = pathname === '/' || pathname === '';

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E8E8E8]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Right Zone (RTL): Mobile Menu + Desktop Brand */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="فتح القائمة"
              aria-expanded={drawerOpen}
              className="lg:hidden w-11 h-11 rounded-xl flex items-center justify-center text-[#171717] hover:bg-[#F7F7F7] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden lg:block">
              <AppLink to="/" ariaLabel="الصفحة الرئيسية الصفقة">
                <SafkaLogo variant="dark" compact />
              </AppLink>
            </div>
          </div>

          {/* Center Zone (Mobile Logo / Desktop Nav Links) */}
          <div className="lg:hidden">
            <AppLink to="/" ariaLabel="الصفحة الرئيسية الصفقة">
              <SafkaLogo variant="dark" compact />
            </AppLink>
          </div>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-neutral-600"
          >
            {PRIMARY_NAV.map((item) => {
              const active = pathname === item.to;
              return (
                <AppLink
                  key={item.to}
                  to={item.to}
                  ariaCurrent={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-[#171717] font-bold border-[#FF7900]'
                      : 'border-transparent hover:text-[#171717]'
                  }`}
                >
                  {item.label}
                </AppLink>
              );
            })}
          </nav>

          {/* Left Zone (RTL): Search (Desktop) + Cart + Back Button (Mobile Inner Pages) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden lg:block w-64 xl:w-72">
              <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                onSubmit={handleSearchSubmit}
                className="h-10"
              />
            </div>

            {/* Desktop Cart Drawer Trigger + Mobile Home Cart Link */}
            <button
              type="button"
              onClick={openDrawer}
              aria-label="فتح سلة التسوق"
              className="hidden lg:inline-flex relative h-10 px-4 rounded-xl bg-[#171717] text-white hover:bg-[#2B2B2B] transition-colors items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="text-xs font-bold">السلة</span>
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF7900] text-white text-[11px] font-extrabold tabular-nums inline-flex items-center justify-center">
                {totalCount}
              </span>
            </button>

            {isHome ? (
              <AppLink
                to="/cart"
                ariaLabel="سلة التسوق"
                className="lg:hidden relative w-11 h-11 rounded-xl text-[#171717] hover:bg-[#F7F7F7] transition-colors inline-flex items-center justify-center"
              >
                <ShoppingCart className="w-5 h-5" />
                <span className="absolute top-1 left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF7900] text-white text-[10px] font-extrabold tabular-nums inline-flex items-center justify-center">
                  {totalCount}
                </span>
              </AppLink>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) window.history.back();
                  else navigate('/');
                }}
                aria-label="رجوع"
                className="lg:hidden w-11 h-11 rounded-xl flex items-center justify-center text-[#171717] hover:bg-[#F7F7F7] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Slide-over Navigation Drawer for Mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="قائمة التنقل"
            className="relative z-10 w-80 max-w-[85vw] bg-[#171717] text-white h-full flex flex-col justify-between overflow-y-auto border-l border-neutral-800"
          >
            <div>
              <div className="flex items-center justify-between px-5 h-16 border-b border-neutral-800">
                <SafkaLogo variant="light" compact />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-neutral-400 hover:bg-neutral-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-1">
                <p className="px-3 py-1.5 text-xs font-bold text-[#FF7900]">تصفح المتجر</p>
                {PRIMARY_NAV.map((item) => (
                  <AppLink
                    key={item.to}
                    to={item.to}
                    ariaCurrent={pathname === item.to ? 'page' : undefined}
                    onClick={() => setDrawerOpen(false)}
                    className={`block px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                      pathname === item.to
                        ? 'bg-[#FF7900] text-white'
                        : 'text-neutral-200 hover:bg-neutral-800'
                    }`}
                  >
                    {item.label}
                  </AppLink>
                ))}
              </div>
              <div className="p-4 pt-2 border-t border-neutral-800 space-y-1">
                <p className="px-3 py-1.5 text-xs font-bold text-neutral-400">الصفحات الإضافية</p>
                {POLICY_LINKS.map((item) => (
                  <AppLink
                    key={item.to}
                    to={item.to}
                    ariaCurrent={pathname === item.to ? 'page' : undefined}
                    onClick={() => setDrawerOpen(false)}
                    className={`block px-3 py-2 rounded-xl text-sm transition-colors ${
                      pathname === item.to
                        ? 'bg-[#FF7900] text-white font-bold'
                        : 'text-neutral-300 hover:bg-neutral-800'
                    }`}
                  >
                    {item.label}
                  </AppLink>
                ))}
              </div>
            </div>
            <div className="p-4 border-t border-neutral-800 bg-neutral-900 text-xs text-neutral-400">
              الدفع عند الاستلام متاح لجميع محافظات مصر
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
