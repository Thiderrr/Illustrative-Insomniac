import type { Currency, OrderStatus } from '../types';

export function formatMoney(amount: number, currency: Currency): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  if (currency === 'PHP') {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function detectDefaultCurrency(): Currency {
  if (typeof window === 'undefined') return 'PHP';
  try {
    const saved = window.localStorage.getItem('ii_currency');
    if (saved === 'PHP' || saved === 'USD') return saved;
    const lang = navigator.language?.toLowerCase() || '';
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (lang.includes('-ph') || lang.startsWith('fil') || lang.startsWith('tl') || tz === 'Asia/Manila') {
      return 'PHP';
    }
    return 'USD';
  } catch {
    return 'PHP';
  }
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; badgeClass: string }
> = {
  pending_deposit: {
    label: 'Pending Deposit',
    description: 'Slot held for 24 hours until deposit is confirmed.',
    badgeClass: 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)] border-[var(--color-warning-border)]',
  },
  deposit_paid: {
    label: 'Deposit Paid',
    description: 'Deposit confirmed; awaiting artist review & acceptance.',
    badgeClass: 'bg-[var(--color-info-bg)] text-[var(--color-info-text)] border-[var(--color-info-border)]',
  },
  in_progress: {
    label: 'In Progress',
    description: 'Artist accepted the brief and is illustrating your commission.',
    badgeClass: 'bg-[var(--color-info-bg)] text-[var(--color-info-text)] border-[var(--color-info-border)]',
  },
  awaiting_approval: {
    label: 'Awaiting Approval',
    description: 'Watermarked preview uploaded for your review.',
    badgeClass: 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)] border-[var(--color-warning-border)]',
  },
  balance_due: {
    label: 'Balance Due',
    description: 'Preview approved! Pay remaining balance to unlock final high-res files.',
    badgeClass: 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)] border-[var(--color-warning-border)]',
  },
  completed: {
    label: 'Completed',
    description: 'Balance paid and final high-resolution files released.',
    badgeClass: 'bg-[var(--color-success-bg)] text-[var(--color-success-text)] border-[var(--color-success-border)]',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Order was cancelled and the commission slot has been freed.',
    badgeClass: 'bg-[var(--color-error-bg)] text-[var(--color-error-text)] border-[var(--color-error-border)]',
  },
  refunded: {
    label: 'Refunded',
    description: 'Payment refunded per the Refund Policy; slot freed.',
    badgeClass: 'bg-[var(--color-error-bg)] text-[var(--color-error-text)] border-[var(--color-error-border)]',
  },
};

export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  'pending_deposit',
  'deposit_paid',
  'in_progress',
  'awaiting_approval',
  'balance_due',
];
