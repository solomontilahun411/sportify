import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { CompareBar } from './components/CompareBar';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RouteSeo } from './components/RouteSeo';
import { ToastContainer } from './components/ToastContainer';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { CompareProvider } from './context/CompareContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { LanguageProvider } from './context/LanguageContext';
import { StoreProvider } from './context/StoreContext';
import { HomePage } from './pages/HomePage';

const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((m) => ({ default: m.CatalogPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrdersPage = lazy(() =>
  import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const GiftCardsPage = lazy(() =>
  import('./pages/GiftCardsPage').then((m) => ({ default: m.GiftCardsPage }))
);
const WholesalePage = lazy(() =>
  import('./pages/WholesalePage').then((m) => ({ default: m.WholesalePage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, search]);
  return null;
}

function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="mx-auto flex min-h-[55vh] max-w-[1440px] flex-col items-center justify-center px-6 py-20"
    >
      <div className="h-0.5 w-32 overflow-hidden bg-[#E5E5E5]">
        <div className="h-full w-1/2 bg-black animate-pulse" />
      </div>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
        Loading SPORTIFY
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <LanguageProvider>
          <CurrencyProvider>
            <AuthProvider>
              <CompareProvider>
                <CartProvider>
                  <ScrollToTop />
                  <RouteSeo />
                  <div className="flex min-h-screen flex-col bg-white text-[#111111]">
                    <Header />
                    <div className="flex-1">
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/catalog" element={<CatalogPage />} />
                          <Route path="/product/:slug" element={<ProductDetailPage />} />
                          <Route path="/compare" element={<ComparePage />} />
                          <Route path="/gift-cards" element={<GiftCardsPage />} />
                          <Route path="/wholesale" element={<WholesalePage />} />
                          <Route path="/wishlist" element={<WishlistPage />} />
                          <Route path="/checkout" element={<CheckoutPage />} />
                          <Route path="/orders" element={<OrdersPage />} />
                          <Route path="/account" element={<AccountPage />} />
                          <Route path="/admin" element={<AdminDashboardPage />} />
                          <Route path="/about" element={<AboutPage />} />
                          <Route path="/contact" element={<ContactPage />} />
                          <Route path="*" element={<NotFoundPage />} />
                        </Routes>
                      </Suspense>
                    </div>
                    <Footer />
                    <CompareBar />
                    <CartDrawer />
                    <ToastContainer />
                    <OfflineIndicator />
                  </div>
                </CartProvider>
              </CompareProvider>
            </AuthProvider>
          </CurrencyProvider>
        </LanguageProvider>
      </StoreProvider>
    </BrowserRouter>
  );
}
