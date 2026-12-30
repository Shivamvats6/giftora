import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { errMsg } from '../../lib/api';
import { Button, Input } from '../../components/ui';
import { AuthShell } from '../../components/store/Section';
import { usePageTitle } from '../../components/store/hooks';

export default function Login() {
  usePageTitle('Sign in', { noindex: true });
  const { user, login } = useApp(); const nav = useNavigate(); const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' }); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const to = loc.state?.from || '/account';
  if (user) return <Navigate to={to} replace />;
  const submit = async e => { e.preventDefault(); setBusy(true); setErr(''); try { await login(f.email, f.password); nav(to, { replace: true }); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return <AuthShell title="Welcome back" subtitle="Sign in to track orders and check out faster." footer={<>New to GIFtora? <Link to="/register" state={loc.state}>Create an account</Link></>}>
    <form onSubmit={submit} className="stack">
      {err && <div className="form-error" role="alert">{err}</div>}
      <Input label="Email" type="email" icon={Mail} autoComplete="username" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
      <Input label="Password" type="password" icon={LockKeyhole} autoComplete="current-password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
      <div style={{ textAlign: 'right', marginTop: -6 }}><Link to="/forgot-password" className="st-link">Forgot password?</Link></div>
      <Button type="submit" size="lg" block loading={busy}>Sign in</Button>
    </form>
  </AuthShell>;
}
