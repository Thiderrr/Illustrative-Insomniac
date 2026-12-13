import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { dataService } from '../services/dataService';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, currency, setCurrency, capacity, myWaitlist, isDemoBackend, refreshSession } =
    useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const activeHold = myWaitlist.find((w) => w.status === 'notified');

  const handleSignOut = async () => {
    await dataService.signOut();
    await refreshSession();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center min-h-[44px] px-3 text-sm font-semibold rounded-lg transition-colors ${
      isActive
        ? 'text-[var(--color-primary-deep)] bg-[var(--color-soft-tint)]'
        : 'text-[var(--color-ink)] hover:text-[var(--color-primary-deep)] hover:bg-[var(--color-soft-tint)]/60'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn-primary"
      >
        Skip to content
      </a>

      {/* Commission Status & Capacity Banner (F-7) */}
      <div
        role="region"
        aria-label="Commission availability status"
        className="border-b border-[var(--color-soft)] bg-[var(--color-soft-tint)] text-[var(--color-ink)] text-xs sm:text-sm"
      >
        <div className="mx-auto max-w-7xl px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            {activeHold ? (
              <>
                <Sparkles className="h-4 w-4 text-[var(--color-primary-deep)] shrink-0" aria-hidden="true" />
                <span>
                  A waitlist slot is held for you!{' '}
                  <Link
                    to="/commissions"
                    className="underline font-bold text-[var(--color-primary-deep)]"
                  >
                    Claim your commission slot now
                  </Link>
                  .
                </span>
              </>
            ) : !capacity.commissions_open ? (
              <>
                <AlertCircle className="h-4 w-4 text-[var(--color-warning-text)] shrink-0" aria-hidden="true" />
                <span>
                  <strong>Commissions Closed:</strong> Browsing remains open while current queue finishes.
                </span>
              </>
            ) : capacity.is_full ? (
              <>
                <AlertCircle className="h-4 w-4 text-[var(--color-warning-text)] shrink-0" aria-hidden="true" />
                <span>
                  <strong>Commissions Full ({capacity.active_count}/{capacity.max_active_commissions} active):</strong>{' '}
                  {capacity.waitlist_full
                    ? 'Waitlist is currently full.'
                    : `Waitlist open (${capacity.waitlist_count}/${capacity.max_waitlist_size} spots used).`}
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-[var(--color-success-text)] shrink-0" aria-hidden="true" />
                <span>
                  <strong>Commissions Open:</strong> {capacity.max_active_commissions - capacity.active_count} of{' '}
                  {capacity.max_active_commissions} slots available · Demo payments active
                </span>
              </>
            )}
          </div>

          {isDemoBackend && (
            <span className="rounded-full bg-white/80 border border-[var(--color-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary-deep)]">
              Local Demo Mode
            </span>
          )}
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-soft)] bg-[var(--color-bg)]/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between gap-3">
          {/* Logo Slot + Text Wordmark (Section 7.1) */}
          <Link
            to="/"
            className="flex items-center gap-2.5 min-h-[44px] pr-2 group"
            aria-label="Illustrative Insomniac Home"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary-deep)] text-white font-[var(--font-display)] font-extrabold text-sm tracking-tight"
            >
              II
            </span>
            <span className="font-[var(--font-display)] text-lg sm:text-xl font-extrabold text-[var(--color-primary-deep)] tracking-tight">
              Illustrative Insomniac
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            <NavLink to="/commissions" className={navLinkClass}>
              Commissions
            </NavLink>
            <NavLink to="/portfolio" className={navLinkClass}>
              Portfolio
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/faq" className={navLinkClass}>
              FAQ
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Right Controls: Currency Switcher + Auth */}
          <div className="hidden lg:flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Currency selector"
              className="inline-flex rounded-lg border border-[var(--color-soft)] bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => setCurrency('PHP')}
                aria-pressed={currency === 'PHP'}
                className={`min-h-[38px] px-2.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  currency === 'PHP'
                    ? 'bg-[var(--color-primary-deep)] text-white'
                    : 'text-[var(--color-ink)] hover:bg-[var(--color-soft-tint)]'
                }`}
              >
                PHP ₱
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                aria-pressed={currency === 'USD'}
                className={`min-h-[38px] px-2.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  currency === 'USD'
                    ? 'bg-[var(--color-primary-deep)] text-white'
                    : 'text-[var(--color-ink)] hover:bg-[var(--color-soft-tint)]'
                }`}
              >
                USD $
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-[var(--color-primary)] bg-white text-xs font-bold text-[var(--color-primary-deep)] hover:bg-[var(--color-soft-tint)]"
                  >
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg bg-[var(--color-soft-tint)] border border-[var(--color-soft)] text-xs font-bold text-[var(--color-primary-deep)] hover:bg-[var(--color-soft)]/60"
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{user.display_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-soft-tint)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center min-h-[44px] px-3 text-sm font-semibold text-[var(--color-primary-deep)] hover:underline"
                >
                  Log in
                </Link>
                <Link to="/signup" className="btn-primary text-sm">
                  Sign up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Currency + Menu Button */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrency(currency === 'PHP' ? 'USD' : 'PHP')}
              aria-label={`Switch currency (currently ${currency})`}
              className="touch-target rounded-lg border border-[var(--color-soft)] bg-white px-2.5 text-xs font-bold text-[var(--color-primary-deep)] cursor-pointer"
            >
              {currency === 'PHP' ? '₱ PHP' : '$ USD'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white text-[var(--color-primary-deep)] cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[var(--color-soft)] bg-white px-4 py-4 space-y-2">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              <NavLink to="/commissions" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Commissions
              </NavLink>
              <NavLink to="/portfolio" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Portfolio
              </NavLink>
              <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                About
              </NavLink>
              <NavLink to="/faq" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                FAQ
              </NavLink>
              <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Contact
              </NavLink>
            </nav>
            <div className="pt-3 border-t border-[var(--color-soft)] flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary w-full justify-start"
                  >
                    <User className="h-4 w-4" /> My Orders & Account ({user.display_name})
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary w-full justify-start"
                    >
                      <Shield className="h-4 w-4" /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="btn-secondary w-full justify-start"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Footer (--color-ink dark surface per Section 7.2) */}
      <footer className="mt-16 bg-[var(--color-ink)] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-[var(--font-display)] text-lg font-extrabold text-white">
              Illustrative Insomniac
            </p>
            <p className="mt-2 text-sm text-[#D8D6E0] leading-relaxed">
              Fixed-price custom art commissions with transparent deposits, milestone previews, and clear turnaround. Strictly SFW (no NSFW or gore).
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-soft)]">
              Explore
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/commissions" className="hover:underline text-white/90">
                  All Commission Tiers
                </Link>
              </li>
              <li>
                <Link to="/portfolio" className="hover:underline text-white/90">
                  Portfolio Gallery
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:underline text-white/90">
                  About the Artist
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:underline text-white/90">
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-soft)]">
              Policies & Help
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/terms" className="hover:underline text-white/90">
                  Commission Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:underline text-white/90">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:underline text-white/90">
                  Privacy Policy & Cookie Notice
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:underline text-white/90">
                  Contact Form
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-soft)]">
              Currencies & Payments
            </h2>
            <p className="mt-3 text-sm text-[#D8D6E0]">
              Supported currencies: PHP (GCash & PayPal) and USD (PayPal). Demo release — no real payments are charged.
            </p>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="mx-auto max-w-7xl px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#D8D6E0]">
            <span>© {new Date().getFullYear()} Illustrative Insomniac. All rights reserved.</span>
            <span>Essential cookies & local storage used only for auth and currency preference.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
