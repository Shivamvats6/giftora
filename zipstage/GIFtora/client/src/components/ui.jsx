import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Info, Loader2, Search, ImagePlus, X, Inbox } from 'lucide-react';
import api, { errMsg, mediaUrl } from '../lib/api';

/* ---------------- Button ---------------- */
export function Button({ variant = 'primary', size, block, loading, icon: Icon, children, className = '', as: As = 'button', ...p }) {
  const cls = `btn btn-${variant}${size ? ` btn-${size}` : ''}${block ? ' btn-block' : ''}${!children && Icon ? ' btn-icon' : ''} ${className}`;
  return <As className={cls} {...(As === 'button' ? { type: p.type || 'button' } : {})} {...p} disabled={p.disabled || loading}>{loading ? <span className="spinner" /> : Icon && <Icon size={size === 'sm' ? 15 : 18} />}{children}</As>;
}

/* ---------------- Form controls ---------------- */
export function Field({ label, hint, error, children, className = '', required, htmlFor }) {
  return <div className={`field ${className}`}>{label && <label htmlFor={htmlFor}>{label}{required && <span style={{ color: 'var(--danger)' }}>*</span>}</label>}{children}{hint && !error && <span className="hint">{hint}</span>}{error && <span className="error">{error}</span>}</div>;
}
export function Input({ label, hint, error, icon: Icon, className = '', fieldClass = '', required, ...p }) {
  const id = useId();
  const input = Icon ? <div className="input-group"><Icon className="lead" size={18} /><input id={id} className={`input ${className}`} aria-invalid={!!error} required={required} {...p} /></div> : <input id={id} className={`input ${className}`} aria-invalid={!!error} required={required} {...p} />;
  return label || hint || error ? <Field label={label} hint={hint} error={error} className={fieldClass} required={required} htmlFor={id}>{input}</Field> : input;
}
export function Textarea({ label, hint, error, className = '', fieldClass = '', ...p }) {
  const id = useId();
  return <Field label={label} hint={hint} error={error} className={fieldClass} htmlFor={id}><textarea id={id} className={`textarea ${className}`} aria-invalid={!!error} {...p} /></Field>;
}
export function Select({ label, hint, error, options = [], placeholder, className = '', fieldClass = '', children, ...p }) {
  const id = useId();
  const el = <select id={id} className={`select ${className}`} aria-invalid={!!error} {...p}>{placeholder !== undefined && <option value="">{placeholder}</option>}{options.map(o => typeof o === 'object' ? <option key={o.value} value={o.value}>{o.label}</option> : <option key={o} value={o}>{o}</option>)}{children}</select>;
  return label || hint || error ? <Field label={label} hint={hint} error={error} className={fieldClass} htmlFor={id}>{el}</Field> : el;
}
export function Switch({ checked, onChange, label, hint, disabled }) {
  return <label className="switch" style={disabled ? { opacity: .55, pointerEvents: 'none' } : undefined}><input type="checkbox" role="switch" checked={!!checked} onChange={e => onChange?.(e.target.checked)} /><span className="track" /><span><span>{label}</span>{hint && <span className="hint" style={{ display: 'block', fontWeight: 450, fontSize: 12, color: 'var(--muted)' }}>{hint}</span>}</span></label>;
}
export function Checkbox({ checked, onChange, children }) { return <label className="check"><input type="checkbox" checked={!!checked} onChange={e => onChange?.(e.target.checked)} /><span>{children}</span></label>; }
export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }) {
  const [v, setV] = useState(value || '');
  const t = useRef();
  useEffect(() => setV(value || ''), [value]);
  return <div className={`input-group ${className}`}><Search className="lead" size={18} /><input className="input" value={v} placeholder={placeholder} onChange={e => { setV(e.target.value); clearTimeout(t.current); const x = e.target.value; t.current = setTimeout(() => onChange?.(x), 350); }} /></div>;
}

/** 6-digit style OTP entry. Pastes and auto-advances. */
export function OtpInput({ length = 6, value, onChange, autoFocus }) {
  const refs = useRef([]);
  const chars = Array.from({ length }, (_, i) => value?.[i] || '');
  const set = (i, ch) => { const a = chars.slice(); a[i] = ch; onChange(a.join('')); };
  return <div className="otp-input" onPaste={e => { const d = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length); if (d) { e.preventDefault(); onChange(d); refs.current[Math.min(d.length, length - 1)]?.focus(); } }}>
    {chars.map((c, i) => <input key={i} ref={el => (refs.current[i] = el)} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1} value={c} autoFocus={autoFocus && i === 0} aria-label={`Digit ${i + 1}`}
      onChange={e => { const d = e.target.value.replace(/\D/g, ''); set(i, d.slice(-1)); if (d && i < length - 1) refs.current[i + 1]?.focus(); }}
      onKeyDown={e => { if (e.key === 'Backspace' && !c && i > 0) refs.current[i - 1]?.focus(); if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus(); if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus(); }} />)}
  </div>;
}

/* ---------------- Surface ---------------- */
export const Card = ({ className = '', pad, children, ...p }) => <div className={`card ${pad ? 'card-pad' : ''} ${className}`} {...p}>{children}</div>;
export const CardHead = ({ title, sub, actions, icon: Icon }) => <div className="card-head">{Icon && <span className="avatar" style={{ width: 34, height: 34, borderRadius: 10 }}><Icon size={17} /></span>}<div style={{ flex: 1, minWidth: 0 }}><h3>{title}</h3>{sub && <div className="sub">{sub}</div>}</div>{actions}</div>;
const BADGE_TONE = { pending: 'warning', created: 'warning', confirmed: 'info', processing: 'info', completed: 'success', paid: 'success', cancelled: 'neutral', failed: 'danger', refunded: 'orange', new: 'info', 'in-review': 'warning', 'quote-sent': 'orange', offline: 'success', enquiry: 'info', contacted: 'warning', 'in-discussion': 'warning', converted: 'success', closed: 'neutral', active: 'success', inactive: 'neutral', delivered: 'success', demo: 'neutral' };
export const Badge = ({ tone, status, plain, children, className = '' }) => <span className={`badge badge-${tone || BADGE_TONE[String(status || children).toLowerCase()] || 'neutral'} ${plain ? 'plain' : ''} ${className}`}>{children ?? String(status).replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase())}</span>;
export const StatusBadge = ({ status }) => status ? <Badge status={status} /> : null;

export function Tabs({ tabs, value, onChange, line, className = '' }) {
  return <div className={`tabs ${line ? 'tabs-line' : ''} ${className}`} role="tablist">{tabs.map(t => { const v = t.value ?? t; const label = t.label ?? t; return <button type="button" key={v} role="tab" aria-selected={value === v} className={`tab ${value === v ? 'active' : ''}`} onClick={() => onChange(v)}>{t.icon && <t.icon size={16} />}{label}{t.count !== undefined && <span className="badge plain badge-neutral" style={{ height: 20, padding: '0 7px' }}>{t.count}</span>}</button>; })}</div>;
}

/* ---------------- Overlay: modal / drawer / dropdown ---------------- */
function useLock(active) {
  useEffect(() => { if (!active) return; const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, [active]);
}
export function Modal({ open, onClose, title, children, footer, size = '', dismissable = true }) {
  useLock(open);
  useEffect(() => { if (!open || !dismissable) return; const h = e => e.key === 'Escape' && onClose?.(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [open, onClose, dismissable]);
  if (!open) return null;
  return createPortal(<div className="overlay" onMouseDown={e => e.target === e.currentTarget && dismissable && onClose?.()}><div className={`modal ${size}`} role="dialog" aria-modal="true" aria-label={title}>{title && <div className="modal-head"><h3>{title}</h3>{dismissable && <Button variant="ghost" size="sm" icon={X} onClick={onClose} aria-label="Close" />}</div>}<div className="modal-body">{children}</div>{footer && <div className="modal-foot">{footer}</div>}</div></div>, document.body);
}
export function Drawer({ open, onClose, side = 'left', children }) {
  useLock(open);
  useEffect(() => { if (!open) return; const h = e => e.key === 'Escape' && onClose?.(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [open, onClose]);
  if (!open) return null;
  return createPortal(<><div className="drawer-overlay" onClick={onClose} /><aside className={`drawer ${side}`} role="dialog" aria-modal="true">{children}</aside></>, document.body);
}
export function Dropdown({ trigger, children, align = 'right', className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => { if (!open) return; const h = e => { if (!ref.current?.contains(e.target)) setOpen(false); }; const k = e => e.key === 'Escape' && setOpen(false); document.addEventListener('mousedown', h); document.addEventListener('keydown', k); return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); }; }, [open]);
  return <div className={`dropdown ${className}`} ref={ref}><span onClick={() => setOpen(o => !o)} style={{ display: 'contents' }}>{typeof trigger === 'function' ? trigger(open) : trigger}</span>{open && <div className={`menu ${align === 'left' ? 'left' : ''}`} onClick={() => setOpen(false)}>{children}</div>}</div>;
}
export const MenuItem = ({ icon: Icon, danger, children, as: As = 'button', ...p }) => <As className={`menu-item ${danger ? 'danger' : ''}`} {...p}>{Icon && <Icon size={17} />}{children}</As>;
export const MenuSep = () => <div className="menu-sep" />;

/* ---------------- Toasts & confirm ---------------- */
const ToastCtx = createContext(null);
const ConfirmCtx = createContext(null);
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dlg, setDlg] = useState(null);
  const push = useCallback((type, msg) => { const id = Math.random(); setToasts(t => [...t.slice(-3), { id, type, msg }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), type === 'error' ? 6000 : 3500); }, []);
  const toast = useMemo(() => ({ success: m => push('success', m), error: m => push('error', m), info: m => push('info', m), fromError: (e, fb) => push('error', errMsg(e, fb)) }), [push]);
  const confirm = useCallback(opts => new Promise(res => setDlg({ ...opts, res })), []);
  const done = v => { dlg.res(v); setDlg(null); };
  const Icon = { success: CheckCircle2, error: AlertCircle, info: Info };
  return <ToastCtx.Provider value={toast}><ConfirmCtx.Provider value={confirm}>
    {children}
    {createPortal(<div className="toasts" aria-live="polite">{toasts.map(t => { const I = Icon[t.type]; return <div key={t.id} className={`toast ${t.type}`} role="status"><I size={18} /><span>{t.msg}</span></div>; })}</div>, document.body)}
    <Modal open={!!dlg} onClose={() => done(false)} size="" footer={dlg && <><Button variant="outline" onClick={() => done(false)}>{dlg.cancelText || 'Cancel'}</Button><Button variant={dlg.danger ? 'danger' : 'primary'} onClick={() => done(true)}>{dlg.confirmText || 'Confirm'}</Button></>}>
      {dlg && <div><div className={`confirm-icon ${dlg.danger ? 'danger' : ''}`}><AlertTriangle size={24} /></div><h3 style={{ marginBottom: 6 }}>{dlg.title || 'Are you sure?'}</h3><p className="muted" style={{ margin: 0 }}>{dlg.message}</p></div>}
    </Modal>
  </ConfirmCtx.Provider></ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);
export const useConfirm = () => useContext(ConfirmCtx);

/* ---------------- States ---------------- */
export const Skeleton = ({ w = '100%', h = 16, r, style, className = '' }) => <div className={`skeleton ${className}`} style={{ width: w, height: h, borderRadius: r, ...style }} />;
export const SkeletonRows = ({ n = 5 }) => <div style={{ display: 'grid', gap: 14, padding: 20 }}>{Array.from({ length: n }, (_, i) => <div key={i} className="row"><Skeleton w={40} h={40} r={12} /><div style={{ flex: 1, display: 'grid', gap: 8 }}><Skeleton w="45%" /><Skeleton w="25%" h={12} /></div></div>)}</div>;
export const EmptyState = ({ icon: Icon = Inbox, title = 'Nothing here yet', text, action }) => <div className="state"><div className="state-icon"><Icon size={28} /></div><h3>{title}</h3>{text && <p>{text}</p>}{action}</div>;
export const ErrorState = ({ title = 'Something went wrong', text, onRetry }) => <div className="state error"><div className="state-icon"><AlertTriangle size={28} /></div><h3>{title}</h3>{text && <p>{text}</p>}{onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}</div>;
export const Loader = ({ label }) => <div className="state"><Loader2 className="spin" size={28} style={{ animation: 'spin 1s linear infinite', color: 'var(--violet)' }} />{label && <p style={{ margin: 0 }}>{label}</p>}</div>;

/* ---------------- Pagination ---------------- */
export function Pagination({ page, pages, total, limit, onPage }) {
  if (!total) return null;
  const list = []; const add = n => list.push(n);
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) add(i); else if (list[list.length - 1] !== '…') add('…');
  const from = (page - 1) * limit + 1, to = Math.min(total, page * limit);
  return <div className="pagination"><span>{from}–{to} of {total.toLocaleString('en-IN')}</span>{pages > 1 && <div className="pages"><button type="button" className="page-btn" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>{list.map((n, i) => n === '…' ? <span key={i} style={{ padding: '0 4px' }}>…</span> : <button type="button" key={n} className={`page-btn ${n === page ? 'active' : ''}`} onClick={() => onPage(n)} aria-current={n === page}>{n}</button>)}<button type="button" className="page-btn" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button></div>}</div>;
}

/* ---------------- DataTable ---------------- */
/** columns: [{ key, label, render?(row), primary?, right?, full?, hideLabel? }]. On phones every row becomes a card. */
export function DataTable({ columns, rows, loading, error, onRetry, onRowClick, empty, pagination, rowKey = '_id' }) {
  if (error) return <ErrorState text={error} onRetry={onRetry} />;
  if (loading && !rows?.length) return <SkeletonRows />;
  if (!rows?.length) return empty || <EmptyState />;
  return <><div className="table-wrap"><table className="table responsive"><thead><tr>{columns.map(c => <th key={c.key} className={c.right ? 'right' : ''} style={c.width ? { width: c.width } : undefined}>{c.label}</th>)}</tr></thead>
    <tbody style={loading ? { opacity: .55, transition: 'opacity .2s' } : undefined}>{rows.map(r => <tr key={r[rowKey]} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>{columns.map(c => <td key={c.key} data-label={c.label} className={`${c.primary ? 'primary' : ''} ${c.right ? 'right' : ''} ${c.full ? 'full' : ''} ${c.hideLabel ? 'nolabel' : ''}`} onClick={c.stop ? e => e.stopPropagation() : undefined}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody></table></div>
    {pagination && <Pagination {...pagination} />}</>;
}

/* ---------------- Image upload (admin) ---------------- */
export function ImageUpload({ value, onChange, label, hint, accept = 'image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/x-icon' }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const id = useId();
  const pick = async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    if (f.size > 5 * 1024 * 1024) return setErr('File is larger than 5 MB');
    setBusy(true); setErr('');
    try { const fd = new FormData(); fd.append('file', f); const { data } = await api.post('/admin/upload', fd); onChange(data.url); } catch (x) { setErr(errMsg(x, 'Upload failed')); } finally { setBusy(false); }
  };
  return <div className="field">{label && <span className="label">{label}</span>}<div className="img-upload"><div className="preview">{value ? <img src={mediaUrl(value)} alt="" /> : <span className="row" style={{ gap: 8 }}><ImagePlus size={20} />No image</span>}</div>
    <div className="row"><label htmlFor={id} className={`btn btn-outline btn-sm ${busy ? 'disabled' : ''}`} style={{ cursor: 'pointer' }}>{busy ? <span className="spinner" /> : <ImagePlus size={15} />}{value ? 'Replace' : 'Upload'}</label><input id={id} type="file" accept={accept} onChange={pick} className="sr-only" />{value && <Button variant="ghost" size="sm" onClick={() => onChange('')}>Remove</Button>}</div>
    {hint && !err && <span className="hint">{hint}</span>}{err && <span className="error">{err}</span>}</div></div>;
}
