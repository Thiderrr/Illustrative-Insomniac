import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../lib/currency';
import { dataService } from '../services/dataService';
import type { Currency } from '../types';

export function MockCheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshAll } = useApp();

  const paymentId = searchParams.get('paymentId') || '';
  const orderId = searchParams.get('orderId') || '';
  const kind = searchParams.get('kind') || 'deposit';
  const provider = (searchParams.get('provider') || 'paypal').toUpperCase();
  const amount = Number(searchParams.get('amount') || 0);
  const currency = (searchParams.get('currency') || 'PHP') as Currency;

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [failedNotice, setFailedNotice] = useState(false);

  const handleOutcome = async (outcome: 'paid' | 'failed') => {
    setBusy(true);
    setErr(null);
    setFailedNotice(false);
    try {
      await dataService.simulateMockWebhook({
        paymentId,
        orderId,
        outcome,
      });
      await refreshAll();
      if (outcome === 'paid') {
        navigate(`/orders/${orderId}?confirmed=1`, { replace: true });
      } else {
        setFailedNotice(true);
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
        title="Simulated Payment Gateway — Illustrative Insomniac"
        description="Demo payment confirmation screen."
        noindex
      />
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="mb-5 rounded-lg border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-4 py-3 text-sm font-semibold text-[var(--color-info-text)] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Demo: no real payments — simulated {provider} checkout</span>
        </div>

        <div className="card-surface p-6 sm:p-8 space-y-5">
          <div>
            <span className="chip-soft rounded-full px-3 py-1 text-xs font-bold">
              Mock {provider} Session
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-[var(--color-ink)]">
              Confirm {kind === 'balance' ? 'Final Balance' : 'Deposit'} Payment
            </h1>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Trigger the internal webhook event below to simulate a gateway response. Order status updates only upon webhook confirmation.
            </p>
          </div>

          <div className="rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-soft)] p-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Gateway</span>
              <span className="font-bold">{provider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)]">Payment Type</span>
              <span className="font-bold capitalize">{kind}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[var(--color-primary-deep)] pt-1 border-t border-[var(--color-soft)]">
              <span>Amount</span>
              <span>{formatMoney(amount, currency)}</span>
            </div>
          </div>

          {failedNotice && (
            <div className="rounded-lg border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-3.5 text-sm text-[var(--color-error-text)]">
              Payment simulation marked as <strong>Failed</strong>. Your order remains awaiting payment—you can retry below or return to the order page.
            </div>
          )}

          {err && <p className="text-sm font-semibold text-[var(--color-error-text)]">{err}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={busy || !paymentId}
              onClick={() => handleOutcome('paid')}
              className="btn-primary w-full"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{busy ? 'Processing...' : 'Simulate Success'}</span>
            </button>
            <button
              type="button"
              disabled={busy || !paymentId}
              onClick={() => handleOutcome('failed')}
              className="btn-secondary w-full text-[var(--color-error-text)] border-[var(--color-error-border)]"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Simulate Fail</span>
            </button>
          </div>

          {orderId && (
            <div className="text-center pt-2">
              <Link
                to={`/orders/${orderId}`}
                className="text-xs font-bold text-[var(--color-primary-deep)] hover:underline"
              >
                Return to Order Page
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
