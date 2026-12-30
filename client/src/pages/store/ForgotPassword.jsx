import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Button, Input } from '../../components/ui';
import { AuthShell } from '../../components/store/Section';
import { usePageTitle } from '../../components/store/hooks';

export default function ForgotPassword() {
  usePageTitle('Reset password', { noindex: true });
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const submit = async e => { e.preventDefault(); setBusy(true); setErr(''); try { const { data } = await api.post('/auth/forgot', { email }); setMsg(data.message); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return <AuthShell title="Reset your password" subtitle="Enter your email and we will send you a link to choose a new password." footer={<Link to="/login">Back to sign in</Link>}>
    {msg ? <div className="form-ok" role="status">{msg}</div> : <form onSubmit={submit} className="stack">
      {err && <div className="form-error" role="alert">{err}</div>}
      <Input label="Email" type="email" icon={Mail} required value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" />
      <Button type="submit" size="lg" block loading={busy}>Send reset link</Button></form>}
  </AuthShell>;
}
