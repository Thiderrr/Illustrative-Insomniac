import crypto from 'node:crypto';

/**
 * Unified internal payment interface (PRD Section 4.5 & 9).
 * Active provider: 'mock' (demo release).
 * Ready to swap in 'paypal' (PayPal Orders API) and 'gcash' (PayMongo / Xendit).
 */
export function getPaymentProvider(method) {
  const configured = (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase();
  if (configured === 'mock') {
    return mockProvider;
  }
  if (configured === 'live') {
    return method === 'gcash' ? gcashGatewayStub : paypalProviderStub;
  }
  return mockProvider;
}

const mockProvider = {
  name: 'mock',
  async createSession({ paymentId, order, kind, provider, amount, currency, origin }) {
    const providerRef = `DEMO-${provider.toUpperCase()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    return {
      providerRef,
      checkoutUrl: `${origin}/checkout/mock?paymentId=${encodeURIComponent(paymentId)}&orderId=${encodeURIComponent(order.id)}&kind=${encodeURIComponent(kind)}&provider=${encodeURIComponent(provider)}&amount=${encodeURIComponent(amount)}&currency=${encodeURIComponent(currency)}`,
      raw: { mode: 'mock', provider, kind },
    };
  },
  async verifyWebhook({ payload }) {
    // In demo mode, accept payload from our simulated checkout screen
    return {
      verified: true,
      eventId: payload.eventId || `evt_mock_${Date.now()}`,
      providerRef: payload.providerRef,
      paymentId: payload.paymentId,
      outcome: payload.outcome === 'failed' ? 'failed' : 'paid',
      raw: payload,
    };
  },
  async refundPayment({ payment }) {
    return {
      refunded: true,
      refundRef: `DEMO-REFUND-${payment.provider_ref}`,
    };
  },
};

const paypalProviderStub = {
  name: 'paypal',
  async createSession() {
    throw new Error('Live PayPal Orders API is deferred until launch (PRD Section 13). Set PAYMENT_PROVIDER=mock for demo.');
  },
  async verifyWebhook() {
    throw new Error('Live PayPal webhook verification is deferred until launch.');
  },
  async refundPayment() {
    throw new Error('Live PayPal refunds are deferred until launch.');
  },
};

const gcashGatewayStub = {
  name: 'gcash',
  async createSession() {
    throw new Error('Live GCash gateway (PayMongo/Xendit) is deferred until launch (PRD Section 13). Set PAYMENT_PROVIDER=mock for demo.');
  },
  async verifyWebhook() {
    throw new Error('Live GCash webhook verification is deferred until launch.');
  },
  async refundPayment() {
    throw new Error('Live GCash refunds are deferred until launch.');
  },
};
