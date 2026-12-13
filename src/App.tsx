import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SeoHead } from './components/SeoHead';
import { AppProvider, type CatalogSnapshot } from './context/AppContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { LoginPage, SignupPage } from './pages/AuthPages';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutBriefPage } from './pages/CheckoutBriefPage';
import { HomePage } from './pages/HomePage';
import { MockCheckoutPage } from './pages/MockCheckoutPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  PrivacyPolicyPage,
  RefundPolicyPage,
  TermsPage,
} from './pages/StaticPages';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
      <SeoHead
        title="Page Not Found — Illustrative Insomniac"
        description="The requested page could not be found."
        noindex
      />
      <h1 className="text-3xl font-extrabold">Page Not Found</h1>
      <p className="text-sm text-[var(--color-ink-muted)]">
        The page you are looking for does not exist or may have moved.
      </p>
      <a href="/" className="btn-primary">
        Return Home
      </a>
    </div>
  );
}

export function App({ initialCatalog }: { initialCatalog?: CatalogSnapshot }) {
  return (
    <AppProvider initialCatalog={initialCatalog}>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/commissions" element={<CatalogPage mode="all" />} />
          <Route path="/category/:slug" element={<CatalogPage mode="category" />} />
          <Route path="/tag/:slug" element={<CatalogPage mode="tag" />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />

          <Route path="/about" element={<AboutPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/contact" element={<ContactPage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/checkout/brief" element={<CheckoutBriefPage />} />
          <Route path="/checkout/mock" element={<MockCheckoutPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </AppProvider>
  );
}

export default App;
