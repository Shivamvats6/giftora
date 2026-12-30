import { useEffect } from 'react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Gift, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { errMsg } from '../../lib/api';
import { Button, Input } from '../../components/ui';

export default function AdminLogin() {
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m); return () => m.remove(); }, []);
  const { user, isStaff, login, logout, settings } = useApp();
  const [f, setF] = useState({ email: '', password: '' }); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const nav = useNavigate(); const loc = useLocation();
  if (user && isStaff) return <Navigate to={loc.state?.from || '/admin'} replace />;
  const submit = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const u = await login(f.email, f.password); if (u.role === 'customer') { logout(); setErr('This account does not have admin access.'); } else nav(loc.state?.from || '/admin', { replace: true }); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return <div className="adm-login"><div className="adm-login-card">
    <div className="adm-login-art"><span className="brand-mark" style={{ width: 52, height: 52, borderRadius: 16 }}><Gift size={26} /></span><h1>{settings.siteName} admin</h1><p>Manage products, orders, payments and every setting of your store from one place.</p><ul><li><ShieldCheck size={18} />Role-based access</li><li><LockKeyhole size={18} />Credentials stored encrypted</li></ul></div>
    <form onSubmit={submit} className="stack" style={{ gap: 18 }}><div><h2 style={{ marginBottom: 4 }}>Sign in</h2><p className="muted" style={{ margin: 0 }}>Use your staff account.</p></div>
      {err && <div className="form-error" role="alert">{err}</div>}
      <Input label="Email" type="email" icon={Mail} autoComplete="username" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
      <Input label="Password" type="password" icon={LockKeyhole} autoComplete="current-password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
      <Button type="submit" size="lg" block loading={busy}>Sign in</Button></form>
  </div></div>;
}
