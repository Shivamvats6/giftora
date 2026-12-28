import nodemailer from 'nodemailer';

function transportFor(cfg) {
  const secure = cfg.secure === 'ssl';
  return nodemailer.createTransport({
    host: cfg.host, port: Number(cfg.port) || (secure ? 465 : 587), secure,
    requireTLS: cfg.secure === 'tls', ignoreTLS: cfg.secure === 'none',
    auth: cfg.username ? { user: cfg.username, pass: cfg.password } : undefined,
    connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
  });
}
export const smtpProvider = {
  name: 'smtp',
  configured: cfg => !!(cfg.host && cfg.fromEmail),
  async verify(cfg) { await transportFor(cfg).verify(); },
  async send(cfg, { to, subject, html, text, replyTo }) {
    const info = await transportFor(cfg).sendMail({
      from: { name: cfg.fromName || 'GIFtora', address: cfg.fromEmail }, to, subject, html, text, replyTo: replyTo || cfg.replyTo || undefined,
      // Marks this as an automatic transactional message (OTP, receipts) so mail servers do not treat it as bulk mail.
      headers: { 'Auto-Submitted': 'auto-generated', 'X-Auto-Response-Suppress': 'OOF, AutoReply' },
    });
    return { id: info.messageId, accepted: info.accepted };
  },
};
