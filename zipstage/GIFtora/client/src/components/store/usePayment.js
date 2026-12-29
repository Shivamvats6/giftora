import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { useToast } from '../ui';
import { openCheckout } from './razorpay';
import { setCoupon } from './pricing';

/** Runs the Razorpay flow for an order the server created. Paid status is shown only after server verification. */
export function usePayment() {
  const { settings, clearCart } = useApp(); const nav = useNavigate(); const toast = useToast(); const [busy, setBusy] = useState(false);
  const run = async ({ order, checkout }) => {
    const r = await openCheckout({ order, checkout, siteName: settings.siteName, color: settings.primaryColor });
    if (r.status === 'verified') { clearCart(); setCoupon(null); toast.success('Payment confirmed'); nav(`/order-success/${order._id}`, { replace: true }); }
    else if (r.status === 'dismissed') { toast.info('Payment cancelled. You can retry from your order.'); nav(`/order-success/${order._id}`, { replace: true }); }
    else { toast.error(r.message || 'Payment failed'); nav(`/order-success/${order._id}`, { replace: true }); }
  };
  /** Retry payment for an existing unpaid order. */
  const retry = async orderId => {
    setBusy(true);
    try { const { data } = await api.post(`/orders/${orderId}/pay`); await run(data); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return { run, retry, busy, setBusy };
}
