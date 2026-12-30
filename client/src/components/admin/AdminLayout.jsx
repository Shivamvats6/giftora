import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, ExternalLink, Gift, LayoutDashboard, LogOut, Menu, MessagesSquare, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Search, ShoppingBag, Package, UserRound, X, CircleAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import api from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { ADMIN_NAV, flatNav } from './nav';
import { Drawer, Dropdown, MenuItem, MenuSep, Modal, EmptyState } from '../ui';
import { mediaUrl } from '../../lib/api';

function Sidebar({ collapsed, onNavigate }) {
  const { can, settings: s } = useApp();
  return <div className={`adm-side ${collapsed ? 'collapsed' : ''}`}>
    <Link to="/admin" className="adm-brand" onClick={onNavigate}>{s.logo ? <img src={mediaUrl(s.logo)} alt="" className="adm-logo" /> : <span className="brand-mark"><Gift size={20} /></span>}{!collapsed && <span><b>{s.siteName}</b><small>Admin</small></span>}</Link>
    <nav aria-label="Admin">{ADMIN_NAV.map(g => { const items = g.items.filter(i => !i.perm || can(i.perm)); if (!items.length) return null;
      return <div key={g.group} className="adm-group">{!collapsed && <div className="adm-group-label">{g.group}</div>}{collapsed && <div className="adm-group-sep" />}
        {items.map(i => <NavLink key={i.to} to={i.to} end={i.end} onClick={onNavigate} className="adm-link" title={collapsed ? i.label : undefined}><i.icon size={19} />{!collapsed && <span>{i.label}</span>}</NavLink>)}</div>; })}</nav>
  </div>;
}

function Breadcrumbs() {
  const { pathname } = useLocation();
  const segs = pathname.split('/').filter(Boolean).slice(1);
  const crumbs = [{ label: 'Dashboard', to: '/admin' }]; let acc = '/admin';
  segs.forEach((sg, i) => { acc += '/' + sg; const hit = flatNav.find(n => n.to === acc); const isId = /^[0-9a-f]{24}$/i.test(sg) || sg === 'new';
    crumbs.push({ label: hit?.label || (isId ? (sg === 'new' ? 'New' : 'Details') : sg.replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase())), to: i < segs.length - 1 ? acc : null }); });
  if (crumbs.length === 1) return <span className="crumb-now">Dashboard</span>;
  return <nav className="crumbs" aria-label="Breadcrumb">{crumbs.map((c, i) => <span key={i} className="row" style={{ gap: 6 }}>{i > 0 && <ChevronRight size={14} />}{c.to ? <Link to={c.to}>{c.label}</Link> : <span className="crumb-now">{c.label}</span>}</span>)}</nav>;
}

function GlobalSearch({ onPick, autoFocus }) {
  const [q, setQ] = useState(''); const [res, setRes] = useState(null); const [open, setOpen] = useState(false); const nav = useNavigate(); const ref = useRef();
  useEffect(() => { if (q.trim().length < 2) { setRes(null); return; } const t = setTimeout(() => api.get('/admin/search', { params: { q } }).then(r => setRes(r.data)).catch(() => setRes(null)), 280); return () => clearTimeout(t); }, [q]);
  useEffect(() => { const h = e => !ref.current?.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const go = to => { nav(to); setOpen(false); setQ(''); onPick?.(); };
  const groups = res ? [['Orders', res.orders, o => ({ t: o.orderNumber, s: `${o.customer?.name || ''} · ₹${o.total}`, to: `/admin/orders/${o._id}` })], ['Products', res.products, p => ({ t: p.name, s: p.brandName, to: `/admin/products?search=${encodeURIComponent(p.name)}` })], ['Customers', res.customers, c => ({ t: c.name, s: c.email, to: `/admin/customers?search=${encodeURIComponent(c.email)}` })], ['Enquiries', res.enquiries, e => ({ t: e.name, s: e.reference, to: `/admin/enquiries?search=${encodeURIComponent(e.reference)}` })]].filter(g => g[1]?.length) : [];
  return <div className="adm-search" ref={ref}><Search size={18} /><input autoFocus={autoFocus} value={q} onChange={e => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Search orders, products, customers…" aria-label="Search admin" />
    {open && q.trim().length >= 2 && <div className="adm-search-pop">{!res ? <div className="muted" style={{ padding: 16 }}>Searching…</div> : !groups.length ? <div className="muted" style={{ padding: 16 }}>No results for “{q}”.</div> : groups.map(([label, items, map]) => <div key={label}><div className="menu-label">{label}</div>{items.map(it => { const m = map(it); return <button key={it._id} className="menu-item" onClick={() => go(m.to)}><span style={{ flex: 1, minWidth: 0 }}><b className="truncate" style={{ display: 'block' }}>{m.t}</b><small className="muted truncate" style={{ display: 'block', fontWeight: 500 }}>{m.s}</small></span></button>; })}</div>)}</div>}</div>;
}

function Bell_() {
  const [data, setData] = useState({ items: [], unread: 0 }); const nav = useNavigate();
  const load = () => api.get('/admin/notifications').then(r => setData(r.data)).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, []);
  const icon = { order: ShoppingBag, enquiry: MessagesSquare, failed: CircleAlert };
  return <Dropdown trigger={() => <button className="icon-btn" aria-label={`Notifications${data.unread ? `, ${data.unread} new` : ''}`} onClick={() => data.unread && api.post('/admin/notifications/seen').then(() => setTimeout(load, 4000))}><Bell size={20} />{data.unread > 0 && <i className="count warm">{data.unread}</i>}</button>}>
    <div className="notif-pop"><div className="menu-label">Notifications</div>{!data.items.length ? <EmptyState icon={Bell} title="All caught up" text="New orders and enquiries will appear here." /> : data.items.map(n => { const I = icon[n.type] || Bell; return <button key={n.type + n.id} className="menu-item notif" onClick={() => nav(n.link)}><span className={`notif-ico ${n.type}`}><I size={16} /></span><span style={{ flex: 1, minWidth: 0 }}><b className="truncate" style={{ display: 'block', fontSize: 13.5 }}>{n.title}{n.unread && <i className="dot" />}</b><small className="muted truncate" style={{ display: 'block', fontWeight: 500 }}>{n.text} · {timeAgo(n.at)}</small></span></button>; })}</div></Dropdown>;
}

export default function AdminLayout() {
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m); return () => m.remove(); }, []);
  const { user, isStaff, logout, can } = useApp();
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('adm_collapsed') === '1'; } catch { return false; } });
  const [drawer, setDrawer] = useState(false); const [searchModal, setSearchModal] = useState(false);
  const loc = useLocation(); const nav = useNavigate();
  useEffect(() => { setDrawer(false); window.scrollTo({ top: 0 }); }, [loc.pathname]);
  useEffect(() => { try { localStorage.setItem('adm_collapsed', collapsed ? '1' : '0'); } catch { /* */ } }, [collapsed]);
  if (!user) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  if (!isStaff) return <div className="container" style={{ padding: '80px 0' }}><EmptyState icon={X} title="Admin access required" text="This account is a customer account and cannot open the dashboard." action={<Link to="/" className="btn btn-primary">Back to store</Link>} /></div>;
  const bottom = [['Home', '/admin', LayoutDashboard, 'dashboard.view', true], ['Orders', '/admin/orders', ShoppingBag, 'orders.view'], ['Products', '/admin/products', Package, 'products.manage'], ['Enquiries', '/admin/enquiries', MessagesSquare, 'enquiries.manage']].filter(b => can(b[3])).slice(0, 4);

  return <div className={`adm ${collapsed ? 'is-collapsed' : ''}`}>
    <aside className="adm-aside"><Sidebar collapsed={collapsed} /></aside>
    <Drawer open={drawer} onClose={() => setDrawer(false)}><div className="adm-drawer"><Sidebar onNavigate={() => setDrawer(false)} /></div></Drawer>
    <div className="adm-body">
      <header className="adm-top">
        <button className="icon-btn adm-menu-m" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu size={22} /></button>
        <button className="icon-btn adm-menu-d" onClick={() => setCollapsed(c => !c)} aria-label="Toggle sidebar">{collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}</button>
        <div className="adm-crumbs"><Breadcrumbs /></div>
        <div className="adm-top-search"><GlobalSearch /></div>
        <div className="spacer" />
        <button className="icon-btn adm-search-m" onClick={() => setSearchModal(true)} aria-label="Search"><Search size={20} /></button>
        <Link to="/" target="_blank" className="btn btn-soft btn-sm adm-view"><ExternalLink size={15} />View store</Link>
        <Bell_ />
        <Dropdown trigger={o => <button className="adm-user" aria-expanded={o}><span className="avatar" style={{ width: 36, height: 36 }}>{user.name[0]}</span><span className="adm-user-t"><b>{user.name}</b><small>{user.role === 'admin' ? 'Super Admin' : user.role}</small></span></button>}>
          <div className="menu-label">{user.email}</div><MenuItem as={Link} to="/admin/profile" icon={UserRound}>My profile</MenuItem><MenuItem as={Link} to="/" target="_blank" icon={ExternalLink}>View store</MenuItem><MenuSep />
          <MenuItem icon={LogOut} danger onClick={() => { logout(); nav('/admin/login'); }}>Sign out</MenuItem></Dropdown>
      </header>
      <main className="adm-main"><Outlet /></main>
    </div>
    <Modal open={searchModal} onClose={() => setSearchModal(false)} title="Search"><GlobalSearch autoFocus onPick={() => setSearchModal(false)} /></Modal>
    <nav className="adm-bottom" aria-label="Quick">{bottom.map(([l, to, I, , end]) => <NavLink key={to} to={to} end={end} className="bn-item"><span className="bn-ico"><I size={21} /></span><span>{l}</span></NavLink>)}<button className="bn-item" onClick={() => setDrawer(true)}><span className="bn-ico"><MoreHorizontal size={21} /></span><span>More</span></button></nav>
  </div>;
}
