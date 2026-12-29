// Offline sanity checks (no database needed): node src/scripts/selfTest.js
process.env.JWT_SECRET = process.env.JWT_SECRET || 'self-test-secret-self-test-secret-0123456789';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:1/none';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const { encrypt, decrypt, randomOtp, hmac, safeEqual, MASK } = await import('../utils/crypto.js');
const { normalizePhone, escapeRegex, isEmail } = await import('../utils/helpers.js');
const { check, passwordRule } = await import('../middleware/validate.js');
const { sanitize } = await import('../middleware/sanitize.js');
const { toCsv } = await import('../utils/csv.js');
const { verifyCheckoutSignature, verifyWebhookSignature } = await import('../services/razorpay.js');
const { renderLayout, TEMPLATE_META } = await import('../services/email/templates.js');
const { deepMerge } = await import('../services/settings.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok', name); };

t('AES-GCM round trip + tamper safe', () => { const e = encrypt('s3cret'); assert.notEqual(e, 's3cret'); assert.equal(decrypt(e), 's3cret'); assert.equal(decrypt(e.slice(0, -4) + 'AAAA'), ''); });
t('OTP is numeric and right length', () => { for (let i = 0; i < 200; i++) assert.match(randomOtp(6), /^\d{6}$/); assert.match(randomOtp(8), /^\d{8}$/); });
t('OTP hash is not plaintext', () => { const h = hmac('email|a@b.co|register|123456'); assert.ok(!h.includes('123456')); assert.ok(safeEqual(h, h)); });
t('phone normalisation', () => { assert.equal(normalizePhone('98765 43210'), '919876543210'); assert.equal(normalizePhone('+1 415 555 2671'), '14155552671'); assert.equal(normalizePhone('123'), ''); });
t('email + regex escaping', () => { assert.ok(isEmail('a@b.co')); assert.ok(!isEmail('a@b')); assert.equal(escapeRegex('a.*(b)'), 'a\\.\\*\\(b\\)'); });
t('validation', () => { assert.throws(() => check({}, { name: { required: true } })); assert.throws(() => check({ password: 'abcdefgh' }, { password: passwordRule })); assert.equal(check({ password: 'abcdefg1' }, { password: passwordRule }).password, 'abcdefg1'); });
t('mongo operator injection removed', () => { const req = { body: { email: { $gt: '' }, 'a.b': 1, ok: 'x', nested: { $where: 'x', y: 2 } }, query: { q: 'a' }, params: {} }; sanitize(req, {}, () => {}); assert.deepEqual(req.body, { email: {}, ok: 'x', nested: { y: 2 } }); });
t('csv formula injection guard', () => { assert.ok(toCsv([{ a: '=1+1' }], [{ label: 'A', value: 'a' }]).includes("'=1+1")); });
t('razorpay checkout signature', () => { const cfg = { keySecret: 'sec' }; const sig = crypto.createHmac('sha256', 'sec').update('order_1|pay_1').digest('hex'); assert.ok(verifyCheckoutSignature(cfg, 'order_1', 'pay_1', sig)); assert.ok(!verifyCheckoutSignature(cfg, 'order_1', 'pay_2', sig)); assert.ok(!verifyCheckoutSignature(cfg, 'order_1', 'pay_1', 'bad')); });
t('razorpay webhook signature', () => { const body = Buffer.from('{"a":1}'); const sig = crypto.createHmac('sha256', 'wh').update(body).digest('hex'); assert.ok(verifyWebhookSignature('wh', body, sig)); assert.ok(!verifyWebhookSignature('wh', body, '00')); assert.ok(!verifyWebhookSignature('', body, sig)); });
t('email templates escape variables', () => { const m = TEMPLATE_META.welcome; const out = renderLayout({ subject: m.subject, body: m.body, vars: { name: '<script>x</script>', siteName: 'G', shopUrl: 'http://x' }, brand: { siteName: 'G' } }); assert.ok(!out.html.includes('<script>x')); assert.ok(out.html.includes('&lt;script&gt;')); });
t('settings deep merge', () => { assert.deepEqual(deepMerge({ a: { b: 1, c: 2 } }, { a: { b: 9 } }), { a: { b: 9, c: 2 } }); });
t('mask constant', () => assert.equal(MASK, '********'));

// App boots and rejects bad input before touching the database.
const { createApp } = await import('../app.js');
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const j = async (p, o) => { const r = await fetch(base + p, o); return [r.status, await r.json().catch(() => ({})), r.headers]; };
let [s, b, h] = await j('/api/nope'); assert.equal(s, 404);
[s, b] = await j('/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"x"}' }); assert.equal(s, 400); n++; console.log('  ok register validation ->', b.message);
[s] = await j('/api/admin/orders'); assert.equal(s, 401); n++; console.log('  ok admin API rejects anonymous');
[s] = await j('/api/admin/products', { headers: { authorization: 'Bearer forged.token.value' } }); assert.equal(s, 401); n++; console.log('  ok admin API rejects forged token');
[s, , h] = await j('/api/nope'); assert.equal(h.get('x-powered-by'), null); assert.ok(h.get('x-content-type-options')); n++; console.log('  ok security headers present');
server.close();
console.log(`\n${n} checks passed`); process.exit(0);
