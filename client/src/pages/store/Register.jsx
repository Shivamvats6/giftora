import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import api, { errMsg } from '../../lib/api';
import { Button, Input, OtpInput } from '../../components/ui';
import { AuthShell } from '../../components/store/Section';
import { useCooldown, usePageTitle } from '../../components/store/hooks';

/** One OTP verification step (email or phone). Never claims a code was sent unless the server confirms it. */
function VerifyStep({ channel, target, length, onVerified, onBack }) {
  const [code, setCode] = useState(''); const [info, setInfo] = useState(''); const [err, setErr] = useState('');
  const [sending, setSending] = useState(false); const [verifying, setVerifying] = useState(false); const [sent, setSent] = useState(false);
  const [left, setLeft] = useCooldown(); const started = useRef(false);
  const label = channel === 'email' ? 'email' : 'mobile number';
  const send = async () => {
    setSending(true); setErr(''); setInfo('');
    try { const { data } = await api.post('/auth/otp/send', { channel, target }); setSent(true); setLeft(data.resendIn || 45); setInfo(data.devDelivery ? 'Development mode: the code was printed in the server console. It was not delivered to you.' : `We sent a ${length}-digit code to ${target}.`); }
    catch (x) { setErr(errMsg(x)); const ra = x.response?.data?.retryAfter; if (ra) setLeft(Math.min(ra, 600)); } finally { setSending(false); }
  };
  useEffect(() => { if (!started.current) { started.current = true; send(); } }, []); // eslint-disable-line
  const verify = async e => {
    e.preventDefault(); setVerifying(true); setErr('');
    try { const { data } = await api.post('/auth/otp/verify', { channel, target, code }); onVerified(data.token); } catch (x) { setErr(errMsg(x)); setCode(''); } finally { setVerifying(false); }
  };
  return <form onSubmit={verify} className="stack">
    <div><h2 style={{ fontSize: 20, marginBottom: 4 }}>Verify your {label}</h2><p className="muted" style={{ margin: 0 }}>{target}</p></div>
    {info && <div className="form-ok" role="status">{info}</div>}
    {err && <div className="form-error" role="alert">{err}</div>}
    {sent && <><OtpInput length={length} value={code} onChange={setCode} autoFocus /><Button type="submit" size="lg" block loading={verifying} disabled={code.length !== length}>Verify {label}</Button></>}
    <div className="row" style={{ justifyContent: 'space-between' }}><button type="button" className="st-link" onClick={onBack}>Change {label}</button>
      <button type="button" className="st-link" disabled={left > 0 || sending} onClick={send}>{sending ? 'Sending…' : left > 0 ? `Resend in ${left}s` : sent ? 'Resend code' : 'Send code'}</button></div>
  </form>;
}

export default function Register() {
  usePageTitle('Create account', { noindex: true });
  const { user, register, settings, refreshStore } = useApp(); const nav = useNavigate(); const loc = useLocation();
  const otp = settings.otp || {};
  const needEmail = !!otp.requireEmailVerification, len = otp.length || 6;
  const [step, setStep] = useState('form'); const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const needPhone = !!otp.requirePhoneVerification && !!f.phone.trim();
  const [tokens, setTokens] = useState({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const to = loc.state?.from || '/account';
  if (user && step !== 'done') return <Navigate to={to} replace />;
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async t => {
    setBusy(true); setErr('');
    try { await register({ ...f, emailToken: t.emailToken, phoneToken: t.phoneToken }); nav(to, { replace: true }); }
    catch (x) { const m = errMsg(x); setErr(/verify your/i.test(m) ? 'Verification settings changed. Please press Create account again to verify with the OTP.' : m); setStep('form'); if (/verify your/i.test(m)) refreshStore?.(); } finally { setBusy(false); }
  };
  const next = (from, t) => { const order = ['form', ...(needEmail ? ['email'] : []), ...(needPhone ? ['phone'] : []), 'final']; const n = order[order.indexOf(from) + 1]; if (n === 'final') submit(t); else setStep(n); };
  const start = e => {
    e.preventDefault(); setErr(''); setTokens({});
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(f.password)) return setErr('Password must be at least 8 characters and include a letter and a number');
    if (needPhone && f.phone.replace(/\D/g, '').length < 10) return setErr('Enter a valid mobile number');
    next('form', {});
  };
  const steps = ['Details', ...(needEmail ? ['Email'] : []), ...(needPhone ? ['Mobile'] : [])];
  const idx = step === 'form' ? 0 : step === 'email' ? 1 : steps.length - 1;
  return <AuthShell title="Create your account" subtitle={steps.length > 1 ? 'Verify your details to keep your gifts and orders secure.' : 'Join in a minute and start gifting.'} footer={<>Already have an account? <Link to="/login" state={loc.state}>Sign in</Link></>}>
    {steps.length > 1 && <ol className="st-steps" aria-label="Progress">{steps.map((s, i) => <li key={s} className={i < idx ? 'done' : i === idx ? 'now' : ''}><span>{i < idx ? <CheckCircle2 size={16} /> : i + 1}</span>{s}</li>)}</ol>}
    {step === 'form' && <form onSubmit={start} className="stack">
      {err && <div className="form-error" role="alert">{err}</div>}
      <Input label="Full name" icon={UserRound} required autoComplete="name" value={f.name} onChange={set('name')} />
      <Input label="Email" type="email" icon={Mail} required autoComplete="email" value={f.email} onChange={set('email')} />
      <Input label={`Mobile number${needPhone ? '' : ' (optional)'}`} type="tel" inputMode="tel" icon={Phone} required={needPhone} autoComplete="tel" value={f.phone} onChange={set('phone')} hint="Indian numbers can be entered without +91." />
      <Input label="Password" type="password" icon={LockKeyhole} required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} hint="At least 8 characters with a letter and a number." />
      <Button type="submit" size="lg" block loading={busy}>{needEmail || needPhone ? 'Continue' : 'Create account'}</Button>
    </form>}
    {step === 'email' && <VerifyStep channel="email" target={f.email.trim().toLowerCase()} length={len} onBack={() => setStep('form')} onVerified={t => { const n = { ...tokens, emailToken: t }; setTokens(n); next('email', n); }} />}
    {step === 'phone' && <VerifyStep channel="phone" target={f.phone} length={len} onBack={() => setStep('form')} onVerified={t => { const n = { ...tokens, phoneToken: t }; setTokens(n); next('phone', n); }} />}
    {busy && step !== 'form' && <p className="muted" style={{ textAlign: 'center' }}>Creating your account…</p>}
  </AuthShell>;
}
