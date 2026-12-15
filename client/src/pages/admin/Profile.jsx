import { useState } from 'react';
import { KeyRound, Save, ShieldCheck } from 'lucide-react';
import api, { errMsg } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { Button, Input, useToast } from '../../components/ui';
import { PageHeader, Section } from '../../components/admin/kit';
import { initials } from '../../lib/format';

export default function Profile() {
  const { user, refreshUser, setSession } = useApp(); const toast = useToast();
  const [name, setName] = useState(user.name); const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' }); const [busy, setBusy] = useState('');
  const saveName = async e => { e.preventDefault(); setBusy('n'); try { await api.put('/auth/me', { name }); await refreshUser?.(); toast.success('Profile updated'); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(''); } };
  const savePw = async e => { e.preventDefault(); if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match'); setBusy('p'); try { const { data } = await api.post('/auth/change-password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword }); if (data.token) setSession(data); setPw({ currentPassword: '', newPassword: '', confirm: '' }); toast.success('Password changed'); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(''); } };
  return <><PageHeader title="My profile" sub="Your administrator account." />
    <div className="ad-grid-2">
      <form onSubmit={saveName}><Section title="Account"><div className="row"><span className="avatar lg">{initials(user.name)}</span><div><b>{user.email}</b><div className="muted row" style={{ gap: 6 }}><ShieldCheck size={15} /> {user.roleName || user.role}</div></div></div><Input label="Name" value={name} onChange={e => setName(e.target.value)} required /><div><Button type="submit" icon={Save} loading={busy === 'n'} disabled={!name.trim() || name === user.name}>Save</Button></div></Section></form>
      <form onSubmit={savePw}><Section title="Change password"><Input label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} required /><Input label="New password" type="password" autoComplete="new-password" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} hint="At least 8 characters with letters and a number." required /><Input label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} required /><div><Button type="submit" icon={KeyRound} loading={busy === 'p'}>Update password</Button></div></Section></form>
    </div></>;
}
