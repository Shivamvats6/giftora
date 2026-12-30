import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { Button, Input, useToast } from '../../components/ui';
import { AuthShell } from '../../components/store/Section';
import { usePageTitle } from '../../components/store/hooks';

export default function ResetPassword() {
  usePageTitle('Choose a new password', { noindex: true });
  const [q] = useSearchParams(); const nav = useNavigate(); const toast = useToast();
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const token = q.get('token'), email = q.get('email');
  if (!token || !email) return <AuthShell title="Link not valid" subtitle="This reset link is incomplete. Request a new one." footer={<Link to="/forgot-password">Request a new link</Link>} />;
  const submit = async e => {
    e.preventDefault(); setErr('');
    if (pw !== pw2) return setErr('Passwords do not match');
    setBusy(true);
    try { await api.post('/auth/reset', { email, token, password: pw }); toast.success('Password updated. Sign in with your new password.'); nav('/login', { replace: true }); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return <AuthShell title="Choose a new password" subtitle="Use at least 8 characters with a letter and a number.">
    <form onSubmit={submit} className="stack">
      {err && <div className="form-error" role="alert">{err}</div>}
      <Input label="New password" type="password" icon={LockKeyhole} required minLength={8} autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} />
      <Input label="Confirm password" type="password" icon={LockKeyhole} required autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} />
      <Button type="submit" size="lg" block loading={busy}>Update password</Button></form>
  </AuthShell>;
}
