import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './contexts/AuthContext';
import { CatalogProvider } from './contexts/CatalogContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BagPage } from './pages/BagPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CollectionPage } from './pages/CollectionPage';
import { CustomOrderPage } from './pages/CustomOrderPage';
import { CareFaqPage, OurStoryPage } from './pages/EditorialPages';
import { GatewaySandboxPage } from './pages/GatewaySandboxPage';
import { GiftFinderPage } from './pages/GiftFinderPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CatalogProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/collections/:slug" element={<CollectionPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/bag" element={<BagPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/gateway-sandbox" element={<GatewaySandboxPage />} />
              <Route path="/custom-order" element={<CustomOrderPage />} />
              <Route path="/gift-finder" element={<GiftFinderPage />} />
              <Route path="/our-story" element={<OurStoryPage />} />
              <Route path="/care-and-faq" element={<CareFaqPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Layout>
        </CatalogProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
