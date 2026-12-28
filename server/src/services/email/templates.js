// Default email templates. Subject and message are editable in Admin → Email → Templates.
// Placeholders use {{name}} syntax; blank lines separate paragraphs.
export const TEMPLATE_META = {
  registerOtp: { label: 'Registration OTP', vars: ['otp', 'expiryMinutes', 'siteName'], subject: 'Your {{siteName}} verification code: {{otp}}', body: 'Use this code to verify your email and finish creating your account:\n\n{{otp}}\n\nThe code expires in {{expiryMinutes}} minutes. If you did not request it, you can safely ignore this email.' },
  emailVerification: { label: 'Email verification', vars: ['name', 'otp', 'expiryMinutes', 'siteName'], subject: 'Verify your email for {{siteName}}', body: 'Hi {{name}},\n\nYour email verification code is:\n\n{{otp}}\n\nIt expires in {{expiryMinutes}} minutes.' },
  welcome: { label: 'Welcome email', vars: ['name', 'siteName', 'shopUrl'], subject: 'Welcome to {{siteName}}, {{name}}!', body: 'Hi {{name}},\n\nYour account is ready. Explore gift cards, prepaid cards and experiences from brands you love.\n\nStart exploring: {{shopUrl}}' },
  orderConfirmation: { label: 'Order confirmation', vars: ['name', 'orderNumber', 'total', 'itemsList', 'orderUrl', 'siteName'], subject: 'Order {{orderNumber}} received', body: 'Hi {{name}},\n\nThank you for your order {{orderNumber}}.\n\n{{itemsList}}\n\nOrder total: {{total}}\n\nTrack your order: {{orderUrl}}' },
  paymentSuccess: { label: 'Payment successful', vars: ['name', 'orderNumber', 'total', 'paymentId', 'orderUrl'], subject: 'Payment received for order {{orderNumber}}', body: 'Hi {{name}},\n\nWe have received your payment of {{total}} for order {{orderNumber}}.\n\nTransaction ID: {{paymentId}}\n\nView your order: {{orderUrl}}' },
  paymentFailed: { label: 'Payment failed', vars: ['name', 'orderNumber', 'total', 'reason', 'retryUrl'], subject: 'Payment failed for order {{orderNumber}}', body: 'Hi {{name}},\n\nYour payment of {{total}} for order {{orderNumber}} could not be completed.\n\nReason: {{reason}}\n\nYou can try again here: {{retryUrl}}' },
  orderStatus: { label: 'Order status update', vars: ['name', 'orderNumber', 'status', 'note', 'orderUrl'], subject: 'Order {{orderNumber}} is now {{status}}', body: 'Hi {{name}},\n\nThe status of your order {{orderNumber}} has changed to: {{status}}.\n\n{{note}}\n\nView details: {{orderUrl}}' },
  passwordReset: { label: 'Password reset', vars: ['name', 'resetUrl', 'expiryMinutes'], subject: 'Reset your password', body: 'Hi {{name}},\n\nWe received a request to reset your password. Use the link below to choose a new one. It expires in {{expiryMinutes}} minutes.\n\n{{resetUrl}}\n\nIf you did not request this, no action is needed.' },
  enquiryReceived: { label: 'Enquiry received', vars: ['name', 'reference', 'siteName'], subject: 'We received your enquiry {{reference}}', body: 'Hi {{name}},\n\nThanks for contacting {{siteName}}. Your enquiry reference is {{reference}}. Our team will get back to you shortly.' },
  enquiryUpdate: { label: 'Enquiry update', vars: ['name', 'reference', 'statusLabel', 'statusLine', 'message', 'trackLine', 'siteName'], subject: 'Update on your enquiry {{reference}}: {{statusLabel}}', body: 'Hi {{name}},\n\n{{statusLine}}\n\n{{message}}\n\n{{trackLine}}' },
  adminNotification: { label: 'Admin notification', vars: ['title', 'details', 'adminUrl'], subject: '[Admin] {{title}}', body: '{{title}}\n\n{{details}}\n\nOpen dashboard: {{adminUrl}}' },
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fill = (tpl, vars, escape = false) => String(tpl || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] === undefined ? '' : escape ? esc(vars[k]) : String(vars[k])));

const linkify = html => html.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#7045E8;word-break:break-all">$1</a>');

export function renderLayout({ subject, body, vars, brand }) {
  const filled = fill(body, vars, true);
  const paras = filled.split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => {
    const isCode = /^\d{4,8}$/.test(p);
    return isCode
      ? `<p style="margin:22px 0;text-align:center"><span style="display:inline-block;font:700 30px/1 'Courier New',monospace;letter-spacing:8px;background:#F1ECFF;color:#4B2BB5;padding:16px 22px;border-radius:12px">${p}</span></p>`
      : `<p style="margin:0 0 16px;line-height:1.65">${linkify(p.replace(/\n/g, '<br>'))}</p>`;
  }).join('');
  const color = brand.primaryColor || '#7045E8';
  const logo = brand.logoUrl ? `<img src="${esc(brand.logoUrl)}" alt="${esc(brand.siteName)}" height="34" style="display:block;border:0;color:#fff;font:800 20px Arial,sans-serif">` : `<span style="font:800 22px Arial,sans-serif;color:#fff;letter-spacing:-.5px">${esc(brand.siteName)}</span>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(fill(subject, vars))}</title></head><body style="margin:0;background:#FAF9FD;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#211D32">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:560px;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 8px 30px rgba(23,19,41,.08)">
<tr><td bgcolor="#171329" style="background:linear-gradient(135deg,#171329,${color});padding:22px 28px">${logo}</td></tr>
<tr><td style="padding:30px 28px 10px;font-size:15px">${paras}</td></tr>
<tr><td style="padding:18px 28px 28px;font-size:12px;color:#858197;border-top:1px solid #EFEDF5">${esc(brand.siteName)} · ${esc(brand.tagline || '')}<br>${esc(brand.supportEmail || '')}<br>This is an automatic message about your ${esc(brand.siteName)} account. Please do not share your codes with anyone.</td></tr>
</table></td></tr></table></body></html>`;
  const text = fill(body, vars) + `\n\n— ${brand.siteName}`;
  return { subject: fill(subject, vars), html, text };
}
