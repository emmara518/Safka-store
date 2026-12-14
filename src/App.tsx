import React from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { CartProvider } from './context/CartContext';
import { RouterProvider, useRouter } from './lib/router';
import { CartPage } from './pages/CartPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { ProductsPage } from './pages/ProductsPage';
import { SearchPage } from './pages/SearchPage';
import { NotFoundPage, StaticContentPage } from './pages/StaticPages';

function AppRoutes() {
  const { pathname } = useRouter();

  const isPdp = pathname.startsWith('/product/');
  const isCheckout = pathname === '/checkout';

  let view: React.ReactNode = <NotFoundPage />;
  let routePattern = pathname || '/';

  if (pathname === '/' || pathname === '') {
    routePattern = '/';
    view = <HomePage />;
  } else if (pathname === '/products') {
    view = <ProductsPage />;
  } else if (pathname === '/categories') {
    view = <CategoriesPage />;
  } else if (pathname === '/search') {
    view = <SearchPage />;
  } else if (isPdp) {
    const productId = decodeURIComponent(pathname.replace(/^\/product\//, '').split('/')[0] || '');
    routePattern = productId ? '/product/[id]' : '/404';
    view = productId ? <ProductDetailsPage productId={productId} /> : <NotFoundPage />;
  } else if (pathname === '/cart') {
    view = <CartPage />;
  } else if (isCheckout) {
    view = <CheckoutPage />;
  } else if (pathname.startsWith('/order-confirmation/')) {
    const serial = decodeURIComponent(pathname.replace(/^\/order-confirmation\//, ''));
    routePattern = '/order-confirmation/[serial]';
    view = <OrderConfirmationPage serialNumber={serial} />;
  } else if (pathname === '/track') {
    view = <OrderTrackingPage />;
  } else if (pathname === '/about') {
    view = <StaticContentPage page="about" />;
  } else if (pathname === '/contact') {
    view = <StaticContentPage page="contact" />;
  } else if (pathname === '/shipping-policy') {
    view = <StaticContentPage page="shipping" />;
  } else if (pathname === '/returns-policy') {
    view = <StaticContentPage page="returns" />;
  } else if (pathname === '/faq') {
    view = <StaticContentPage page="faq" />;
  } else if (pathname === '/privacy') {
    view = <StaticContentPage page="privacy" />;
  } else if (pathname === '/terms') {
    view = <StaticContentPage page="terms" />;
  } else {
    routePattern = '/404';
  }

  return (
    <>
      <Layout hideMobileBottomNav={isPdp || isCheckout}>{view}</Layout>
      <Analytics framework="vite" route={routePattern} path={pathname || '/'} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <RouterProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </RouterProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
