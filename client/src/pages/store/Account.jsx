import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BadgeCheck, Heart, LayoutDashboard, LockKeyhole, LogOut, Package, ShieldAlert } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { Button, Input, Modal, OtpInput, Badge, useToast } from '../../components/ui';
import { useCooldown, usePageTitle } from '../../components/store/hooks';
import { PageHead } from '../../components/store/Section';

function Verify({ channel, open, onClose, onDone }) {
  const [sent, setSent] = useState(false); const [code, setCode] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [left, setLeft] = useCooldown(); const { settings } = useApp();
  const send = async () => { setBusy(true); setErr(''); try { const { data } = await api.post('/auth/me/verify/send', { channel }); setSent(true); setLeft(data.resendIn || 45); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  const confirm = async () => { setBusy(true); setErr(''); try { await api.post('/auth/me/verify/confirm', { channel, code }); onDone(); onClose(); } catch (x) { setErr(errMsg(x)); setCode(''); } finally { setBusy(false); } };
  return <Modal open={open} onClose={onClose} title={`Verify your ${channel === 'email' ? 'email' : 'mobile number'}`}><div className="stack">
    {err && <div className="form-error" role="alert">{err}</div>}
    {!sent ? <Button size="lg" block loading={busy} onClick={send}>Send code</Button> : <><OtpInput length={settings.otp?.length || 6} value={code} onChange={setCode} autoFocus /><Button size="lg" block loading={busy} disabled={code.length < 4} onClick={confirm}>Verify</Button><button className="st-link" disabled={left > 0 || busy} onClick={send}>{left > 0 ? `Resend in ${left}s` : 'Resend code'}</button></>}</div></Modal>;
}

export default function Account() {
  usePageTitle('My account', { noindex: true });
  const { user, logout, refreshUser, isStaff, settings } = useApp(); const nav = useNavigate(); const toast = useToast();
  const [name, setName] = useState(user?.name || ''); const [busy, setBusy] = useState(false); const [verify, setVerify] = useState(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' }); const [pwBusy, setPwBusy] = useState(false);
  const { setSession } = useApp();
  if (!user) return <Navigate to="/login" replace state={{ from: '/account' }} />;
  const saveProfile = async e => { e.preventDefault(); setBusy(true); try { await api.put('/auth/me', { name }); await refreshUser(); toast.success('Profile updated'); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); } };
  const changePw = async e => { e.preventDefault(); setPwBusy(true); try { const { data } = await api.post('/auth/change-password', pw); setSession(data); setPw({ currentPassword: '', newPassword: '' }); toast.success('Password updated'); } catch (x) { toast.error(errMsg(x)); } finally { setPwBusy(false); } };
  const showVerify = settings.otp?.emailEnabled || settings.otp?.phoneEnabled;
  return <><PageHead title={`Hello, ${user.name.split(' ')[0]}`} subtitle={user.email} />
    <div className="container st-account">
      <div className="st-quick"><Link to="/orders" className="card"><Package size={22} /><b>Orders &amp; Enquiries</b><span className="muted">Track and manage</span></Link><Link to="/wishlist" className="card"><Heart size={22} /><b>Wishlist</b><span className="muted">Saved gifts</span></Link>{isStaff && <Link to="/admin" className="card"><LayoutDashboard size={22} /><b>Admin</b><span className="muted">Open dashboard</span></Link>}</div>
      <div className="st-account-grid">
        <form className="card card-pad stack" onSubmit={saveProfile}><h3>Profile</h3><Input label="Full name" value={name} onChange={e => setName(e.target.value)} required /><Input label="Email" value={user.email} disabled /><Input label="Mobile" value={user.phone ? `+${user.phone}` : 'Not added'} disabled /><Button type="submit" loading={busy} disabled={name === user.name}>Save changes</Button></form>
        <div className="stack">
          {showVerify && <div className="card card-pad stack"><h3>Verification</h3>
            {[['email', user.email, user.emailVerified, settings.otp?.emailEnabled], ['phone', user.phone && `+${user.phone}`, user.phoneVerified, settings.otp?.phoneEnabled && user.phone]].map(([ch, val, ok, can]) => val && <div key={ch} className="row" style={{ justifyContent: 'space-between' }}><span className="row" style={{ gap: 8 }}>{ok ? <BadgeCheck size={18} color="var(--success)" /> : <ShieldAlert size={18} color="var(--warning)" />}<span><b style={{ textTransform: 'capitalize' }}>{ch === 'phone' ? 'Mobile' : 'Email'}</b><br /><small className="muted">{val}</small></span></span>{ok ? <Badge tone="success">Verified</Badge> : can ? <Button size="sm" variant="soft" onClick={() => setVerify(ch)}>Verify</Button> : <Badge tone="neutral">Not verified</Badge>}</div>)}</div>}
          <form className="card card-pad stack" onSubmit={changePw}><h3>Password</h3><Input label="Current password" type="password" icon={LockKeyhole} autoComplete="current-password" required value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /><Input label="New password" type="password" icon={LockKeyhole} autoComplete="new-password" required minLength={8} value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} hint="At least 8 characters with a letter and a number." /><Button type="submit" loading={pwBusy}>Update password</Button></form>
        </div></div>
      <Button variant="outline" icon={LogOut} onClick={() => { logout(); nav('/'); }}>Sign out</Button>
    </div>
    {verify && <Verify channel={verify} open onClose={() => setVerify(null)} onDone={() => { refreshUser(); toast.success('Verified'); }} />}</>;
}
