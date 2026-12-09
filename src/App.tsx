import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StorefrontLayout } from './components/StorefrontLayout';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import { CheckoutPage, StripeSuccessPage } from './pages/CheckoutPage';
import { EntrancePage } from './pages/EntrancePage';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/InfoPages';
import { OrderQuestionnairePage } from './pages/OrderQuestionnairePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { RetrieveOrderPage } from './pages/RetrieveOrderPage';
import { ShopPage } from './pages/ShopPage';
import { AdminArchivePage } from './pages/admin/AdminArchivePage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminShopPage } from './pages/admin/AdminShopPage';
import { AlternativeHomePage } from './pages/homepages/AlternativeHomePage';
import { FairyHomePage } from './pages/homepages/FairyHomePage';
import { Y2KHomePage } from './pages/homepages/Y2KHomePage';

function StorefrontRoute({ children }: { children: React.ReactNode }) {
  return <StorefrontLayout>{children}</StorefrontLayout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <CartProvider>
          <AdminAuthProvider>
            <Routes>
              {/* Main Three-Door Entrance */}
              <Route path="/" element={<EntrancePage />} />

              {/* Three Distinct Aesthetic Homepages */}
              <Route
                path="/y2k"
                element={
                  <StorefrontRoute>
                    <Y2KHomePage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/alternative"
                element={
                  <StorefrontRoute>
                    <AlternativeHomePage />
                  </StorefrontRoute>
                }
              />
              {/* Graceful redirect if someone visits /goth */}
              <Route path="/goth" element={<Navigate to="/alternative" replace />} />
              <Route
                path="/fairy"
                element={
                  <StorefrontRoute>
                    <FairyHomePage />
                  </StorefrontRoute>
                }
              />

              {/* Shared Themed Storefront Pages */}
              <Route
                path="/shop"
                element={
                  <StorefrontRoute>
                    <ShopPage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/shop/:slug"
                element={
                  <StorefrontRoute>
                    <ProductDetailPage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/faq"
                element={
                  <StorefrontRoute>
                    <FaqPage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/about"
                element={
                  <StorefrontRoute>
                    <AboutPage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/contact"
                element={
                  <StorefrontRoute>
                    <ContactPage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/privacy"
                element={
                  <StorefrontRoute>
                    <PolicyPage kind="privacy" />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/terms"
                element={
                  <StorefrontRoute>
                    <PolicyPage kind="terms" />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/shipping-returns"
                element={
                  <StorefrontRoute>
                    <PolicyPage kind="shipping" />
                  </StorefrontRoute>
                }
              />

              {/* Checkout, Two-Stage Questionnaire & Secure Order Retrieval */}
              <Route
                path="/checkout"
                element={
                  <StorefrontRoute>
                    <CheckoutPage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/checkout/success"
                element={
                  <StorefrontRoute>
                    <StripeSuccessPage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/order-confirmation/:token"
                element={
                  <StorefrontRoute>
                    <OrderQuestionnairePage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/order-questionnaire/:token"
                element={
                  <StorefrontRoute>
                    <OrderQuestionnairePage />
                  </StorefrontRoute>
                }
              />
              <Route
                path="/retrieve-order"
                element={
                  <StorefrontRoute>
                    <RetrieveOrderPage />
                  </StorefrontRoute>
                }
              />

              {/* Private Owner Admin Dashboard */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="orders/:id" element={<AdminOrderDetailPage />} />
                <Route path="shop" element={<AdminShopPage />} />
                <Route path="archive" element={<AdminArchivePage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AdminAuthProvider>
        </CartProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
