import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, Shield, UserCheck } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { DEMO_CREDENTIALS } from '../data/seed';
import { dataService } from '../services/dataService';
import type { Currency } from '../types';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') || '/account';
  const navigate = useNavigate();
  const { isDemoBackend, refreshAll } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      if (resetMode) {
        await dataService.resetPassword(email);
        setMsg(
          isDemoBackend
            ? 'Demo mode: password reset simulated. Use Demo Sign-In below.'
            : 'Password reset link sent! Please check your email.'
        );
      } else {
        const profile = await dataService.signInWithPassword(email, password);
        await refreshAll();
        navigate(profile.role === 'admin' && nextPath === '/account' ? '/admin' : nextPath, {
          replace: true,
        });
      }
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (role: 'buyer' | 'admin') => {
    setBusy(true);
    setErr(null);
    try {
      await dataService.demoSignIn(role);
      await refreshAll();
      navigate(role === 'admin' && nextPath === '/account' ? '/admin' : nextPath, {
        replace: true,
      });
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Log In — Illustrative Insomniac"
        description="Sign in to your Illustrative Insomniac account to commission artwork and track orders."
        noindex
      />
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="card-surface p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--color-ink)]">
              {resetMode ? 'Reset Password' : 'Log In'}
            </h1>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              {resetMode
                ? 'Enter your email to receive a password reset link.'
                : 'Sign in to place commission orders and manage deliveries.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold mb-1">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
              />
            </div>

            {!resetMode && (
              <div>
                <label htmlFor="login-password" className="block text-sm font-semibold mb-1">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
              </div>
            )}

            {err && <p className="text-sm font-semibold text-[var(--color-error-text)]">{err}</p>}
            {msg && <p className="text-sm font-semibold text-[var(--color-success-text)]">{msg}</p>}

            <button type="submit" disabled={busy} className="btn-primary w-full">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{resetMode ? 'Send Reset Link' : busy ? 'Signing in...' : 'Log In'}</span>
            </button>
          </form>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setResetMode((v) => !v);
                setErr(null);
                setMsg(null);
              }}
              className="font-semibold text-[var(--color-primary-deep)] hover:underline cursor-pointer"
            >
              {resetMode ? 'Back to Log In' : 'Forgot password?'}
            </button>
            <Link
              to={`/signup?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-[var(--color-primary-deep)] hover:underline"
            >
              Create an account
            </Link>
          </div>

          {!isDemoBackend ? (
            <div className="pt-3 border-t border-[var(--color-soft)]">
              <button
                type="button"
                onClick={() => dataService.signInWithGoogle().catch((e) => setErr(e.message))}
                className="btn-secondary w-full text-sm"
              >
                Continue with Google
              </button>
            </div>
          ) : (
            <div className="pt-4 border-t border-[var(--color-soft)] space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Quick Local Demo Sign-In
              </p>

              <div className="rounded-lg border border-[var(--color-soft)] bg-[var(--color-soft-tint)]/50 p-3 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[var(--color-primary-deep)]">Admin Account</p>
                    <p className="font-mono text-[11px] text-[var(--color-ink)]">
                      {DEMO_CREDENTIALS.admin.email}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                      Password: {DEMO_CREDENTIALS.admin.password}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setEmail(DEMO_CREDENTIALS.admin.email);
                      setPassword(DEMO_CREDENTIALS.admin.password);
                      setErr(null);
                    }}
                    className="btn-secondary text-[11px] px-2.5 min-h-[36px]"
                  >
                    Fill
                  </button>
                </div>

                <div className="pt-2 border-t border-[var(--color-soft)] flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[var(--color-ink)]">Buyer Account</p>
                    <p className="font-mono text-[11px] text-[var(--color-ink)]">
                      {DEMO_CREDENTIALS.buyer.email}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                      Password: {DEMO_CREDENTIALS.buyer.password}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setEmail(DEMO_CREDENTIALS.buyer.email);
                      setPassword(DEMO_CREDENTIALS.buyer.password);
                      setErr(null);
                    }}
                    className="btn-secondary text-[11px] px-2.5 min-h-[36px]"
                  >
                    Fill
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemoLogin('buyer')}
                  className="btn-secondary text-xs"
                >
                  <UserCheck className="h-4 w-4" />
                  Demo Buyer
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemoLogin('admin')}
                  className="btn-secondary text-xs"
                >
                  <Shield className="h-4 w-4" />
                  Demo Admin
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function SignupPage() {
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next') || '/account';
  const navigate = useNavigate();
  const { currency, refreshAll } = useApp();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState<Currency>(currency);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await dataService.signUp(email, password, displayName, preferredCurrency);
      if (res.needsEmailVerification) {
        setNeedsVerify(true);
      } else {
        await refreshAll();
        navigate(nextPath, { replace: true });
      }
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Sign Up — Illustrative Insomniac"
        description="Create an account to commission custom artwork from Illustrative Insomniac."
        noindex
      />
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="card-surface p-6 sm:p-8 space-y-5">
          <h1 className="text-2xl font-extrabold">Create Buyer Account</h1>
          {needsVerify ? (
            <div className="rounded-lg border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4 text-sm text-[var(--color-success-text)]">
              Verification email sent to <strong>{email}</strong>. Please check your inbox to verify your account, then{' '}
              <Link to="/login" className="underline font-bold">
                log in
              </Link>
              .
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="su-name" className="block text-sm font-semibold mb-1">
                  Display Name
                </label>
                <input
                  id="su-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="su-email" className="block text-sm font-semibold mb-1">
                  Email
                </label>
                <input
                  id="su-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="su-password" className="block text-sm font-semibold mb-1">
                  Password (min 6 characters)
                </label>
                <input
                  id="su-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="su-currency" className="block text-sm font-semibold mb-1">
                  Preferred Currency
                </label>
                <select
                  id="su-currency"
                  value={preferredCurrency}
                  onChange={(e) => setPreferredCurrency(e.target.value as Currency)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                >
                  <option value="PHP">PHP (₱) — GCash & PayPal</option>
                  <option value="USD">USD ($) — PayPal</option>
                </select>
              </div>
              {err && <p className="text-sm font-semibold text-[var(--color-error-text)]">{err}</p>}
              <button type="submit" disabled={busy} className="btn-primary w-full">
                {busy ? 'Creating account...' : 'Sign Up'}
              </button>
            </form>
          )}
          <p className="text-xs text-center text-[var(--color-ink-muted)]">
            Already have an account?{' '}
            <Link
              to={`/login?next=${encodeURIComponent(nextPath)}`}
              className="font-bold text-[var(--color-primary-deep)] hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
