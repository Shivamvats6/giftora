import api, { errMsg } from '../../lib/api';

let loading;
export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.async = true;
    s.onload = () => res(); s.onerror = () => { loading = null; rej(new Error('Could not load the payment window. Check your connection and try again.')); };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Opens Razorpay for an order the server created. Success is trusted only after POST /payments/verify.
 * Resolves with { status: 'verified' | 'failed' | 'dismissed', order?, message? }.
 */
export async function openCheckout({ order, checkout, siteName, color }) {
  await loadRazorpay();
  return new Promise(resolve => {
    let settled = false;
    const done = r => { if (!settled) { settled = true; resolve(r); } };
    const rzp = new window.Razorpay({
      key: checkout.keyId, order_id: checkout.razorpayOrderId, amount: checkout.amount, currency: checkout.currency, name: siteName, description: `Order ${order.orderNumber}`,
      prefill: { name: checkout.name, email: checkout.email, contact: checkout.contact }, theme: { color: color || '#7045E8' },
      handler: async resp => {
        try {
          const { data } = await api.post('/payments/verify', { orderId: order._id, razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature });
          done(data.verified ? { status: 'verified', order: data.order } : { status: 'failed', message: 'We could not confirm this payment.' });
        } catch (e) { done({ status: 'failed', message: errMsg(e, 'We could not confirm this payment.'), unverified: true }); }
      },
      modal: { ondismiss: async () => { if (settled) return; try { await api.post('/payments/cancelled', { orderId: order._id }); } catch { /* ignore */ } done({ status: 'dismissed' }); } },
    });
    rzp.on('payment.failed', async r => {
      const reason = r?.error?.description || 'Payment failed';
      try { await api.post('/payments/failed', { orderId: order._id, reason, razorpay_payment_id: r?.error?.metadata?.payment_id }); } catch { /* ignore */ }
      // The modal stays open so the customer can retry; we only report if they close it.
      window.__giftoraLastPayFail = reason;
    });
    rzp.open();
  });
}
