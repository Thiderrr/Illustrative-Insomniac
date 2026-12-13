import React from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Paintbrush,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { ORDER_STATUS_META } from '../lib/currency';
import type { OrderStatus } from '../types';

const STATUS_ICONS: Record<OrderStatus, React.ReactNode> = {
  pending_deposit: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
  deposit_paid: <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />,
  in_progress: <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />,
  awaiting_approval: <Eye className="h-3.5 w-3.5" aria-hidden="true" />,
  balance_due: <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />,
  completed: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
  cancelled: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  refunded: <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />,
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
    >
      {STATUS_ICONS[status]}
      <span>{meta.label}</span>
    </span>
  );
}
