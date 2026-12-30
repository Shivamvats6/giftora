import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { usePageTitle } from '../../components/store/hooks';
import { PageHead, Prose } from '../../components/store/Section';

const wrap = (title, subtitle, body) => <><PageHead title={title} subtitle={subtitle} /><div className="container st-doc">{body}<p className="muted" style={{ marginTop: 32 }}>Questions? <Link to="/contact" className="st-link">Contact us</Link>.</p></div></>;

export function About() {
  usePageTitle('About us', { description: 'Learn who we are and how we make digital gifting simple, secure and delightful.' }); const { settings: s } = useApp();
  const text = s.pages?.about || `## What we do\n${s.siteName} makes digital gifting simple. Choose a gift card, prepaid card or experience from brands people already love, pay securely, and it is delivered by email within minutes.\n\n## Gifting for people and teams\nWhether it is a birthday, a festival or a thank-you to your whole company, you can send one gift or thousands. Our corporate gifting team helps with bulk orders and invoicing.\n\n## Built to be trusted\n- Payments are processed by Razorpay and verified on our servers before an order is confirmed.\n- Accounts are protected with one-time passwords sent to your email and mobile number.\n- A real support team is available when you need help with an order.`;
  return wrap('About us', s.tagline, <Prose text={text} />);
}
const FAQ = [['How will I receive my gift?', 'Digital gifts are delivered to the email address on your order after your payment is confirmed. Check your spam folder if it does not appear within a few minutes.'], ['Which payment methods are accepted?', 'When online payments are enabled you can pay with UPI, cards, net banking and wallets through Razorpay. If online payments are paused, you can send an enquiry and our team will share a quote and payment link.'], ['Why do I need to verify my email and mobile number?', 'Verification keeps your account and orders secure. We send a one-time code to confirm the details you enter at sign-up.'], ['Can I cancel or change an order?', 'Unpaid orders can be cancelled from the order page. Once a digital gift is paid for and issued, changes depend on the brand’s terms. Contact support and we will help.'], ['How long are gift cards valid?', 'Validity is shown on each product page under Terms and is set by the card issuer.'], ['Do you offer bulk or corporate orders?', 'Yes. Use the Corporate gifting page to request a quote.']];
export function Faqs() {
  const { settings: s } = useApp(); const [open, setOpen] = useState(0);
  const list = s.pages?.faqs?.length ? s.pages.faqs.map(f => [f.q, f.a]) : FAQ;
  usePageTitle('Frequently asked questions', { description: 'Answers about ordering, delivery, redemption, payments and refunds for digital gift cards.', jsonLd: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.slice(0, 30).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } });
  return wrap('Frequently asked questions', 'Quick answers to common questions.', <div className="st-faq">{list.map(([q, a], i) => <div key={i} className={`st-faq-i ${open === i ? 'open' : ''}`}><button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<ChevronDown size={18} /></button>{open === i && <p>{a}</p>}</div>)}</div>);
}
export function Privacy() {
  usePageTitle('Privacy policy', { description: 'How we collect, use and protect your personal information.' }); const { settings: s } = useApp();
  return wrap('Privacy policy', 'How we handle your information.', <Prose text={s.pages?.privacy || `## Information we collect\nWe collect the details you give us when you register or place an order: your name, email address, mobile number and order history. Payment details are entered on Razorpay’s secure payment window and are not stored on our servers.\n\n## How we use it\n- To create and secure your account, including sending one-time verification codes.\n- To process and deliver your orders and send order updates by email or WhatsApp.\n- To respond to enquiries and provide support.\n\n## Sharing\nWe share information only with service providers needed to run the store, such as our payment processor and messaging providers, and when the law requires it.\n\n## Your choices\nYou can update your profile from your account page. To request deletion of your account, contact us.`} />);
}
export function Terms() {
  usePageTitle('Terms & conditions', { description: 'The terms that apply when you use the site and buy digital gift cards and vouchers.' }); const { settings: s } = useApp();
  return wrap('Terms & conditions', 'Please read these before you order.', <Prose text={s.pages?.terms || `## Using ${s.siteName}\nBy creating an account or placing an order you agree to these terms. You must provide accurate information and keep your login details private.\n\n## Orders and payment\nOrders are confirmed only after payment is verified. Prices are shown in Indian rupees and may change without notice before you pay.\n\n## Digital products\nGift cards and vouchers are issued by third-party brands and are subject to their terms, validity and usage rules shown on each product page.\n\n## Misuse\nWe may suspend accounts that attempt fraud or abuse the service.`} />);
}
export function Refund() {
  usePageTitle('Refund policy', { description: 'When digital gift cards and vouchers can be refunded or cancelled.' }); const { settings: s } = useApp();
  return wrap('Refund policy', 'When and how refunds work.', <Prose text={s.pages?.refund || `## Digital gifts\nBecause digital gift cards and vouchers are delivered instantly, they are generally non-refundable once issued.\n\n## When we will refund\n- Your payment was taken but the order could not be fulfilled.\n- You were charged more than once for the same order.\n- The product delivered was not as described.\n\n## How to ask\nContact us with your order number. Approved refunds are returned to the original payment method; timing depends on your bank.`} />);
}
