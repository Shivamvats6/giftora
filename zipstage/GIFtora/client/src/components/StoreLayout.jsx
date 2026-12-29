import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Home, LayoutGrid, LogOut, MessageCircle, Package, Search, ShoppingBag, Compass, User, X, Instagram, Facebook, Twitter, Linkedin, Youtube, Mail, Phone, MapPin, ChevronDown, ShieldCheck, LayoutDashboard, Menu, ChevronRight, Gift, CreditCard, Plane, Users, Briefcase } from 'lucide-react';
import { useApp } from '../context/AppContext';
import Brand from './Brand';
import { Dropdown, MenuItem, MenuSep } from './ui';

const NAV = [['Gift Cards', '/gift-cards'], ['Prepaid Cards', '/prepaid-cards'], ['Travel & Experiences', '/travel'], ['Employee Benefits', '/benefits'], ['Corporate Gifting', '/corporate']];
const NAV_ICON = [Gift, CreditCard, Plane, Users, Briefcase];
const BOTTOM = [['Home', '/', Home, true], ['Explore', '/shop', Compass], ['Categories', '/categories', LayoutGrid], ['Orders', '/orders', Package], ['Account', '/account', User]];

function SearchBar({ autoFocus, onDone, className = '' }) {
  const nav = useNavigate(); const [q, setQ] = useState('');
  return <form className={`search ${className}`} role="search" onSubmit={e => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q.trim())}`); onDone?.(); } }}>
    <Search size={18} /><input autoFocus={autoFocus} value={q} onChange={e => setQ(e.target.value)} placeholder="Search gift cards, brands, experiences" aria-label="Search" enterKeyHint="search" />
  </form>;
}

export default function StoreLayout() {
  const { settings: s, cartCount, wishIds, user, logout, isStaff } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); setSearchOpen(false); setMenuOpen(false); }, [loc.pathname]);
  useEffect(() => { document.body.style.overflow = menuOpen ? 'hidden' : ''; const k = e => e.key === 'Escape' && setMenuOpen(false); window.addEventListener('keydown', k); return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); }; }, [menuOpen]);
  const social = [['instagram', Instagram], ['facebook', Facebook], ['twitter', Twitter], ['linkedin', Linkedin], ['youtube', Youtube]].filter(([k]) => s.social?.[k]);
  const hideChrome = loc.pathname.startsWith('/checkout');

  return <div className="store">
    {s.announcement && <div className="announce"><span>{s.announcement}</span></div>}
    <header className="site-header">
      <div className="container header-in">
        <Brand />
        <nav className="main-nav" aria-label="Main">{NAV.map(([l, to]) => <NavLink key={to} to={to}>{l}</NavLink>)}</nav>
        <SearchBar className="header-search" />
        <div className="header-actions">
          <Link to="/wishlist" className="icon-btn" aria-label="Wishlist"><Heart size={21} />{wishIds.length > 0 && <i className="count">{wishIds.length}</i>}</Link>
          <Link to="/cart" className="icon-btn" aria-label={`Cart, ${cartCount} items`}><ShoppingBag size={21} />{cartCount > 0 && <i className="count warm">{cartCount}</i>}</Link>
          <Link to={user ? '/account' : '/login'} className="mh-avatar only-mobile" aria-label={user ? 'My account' : 'Sign in'}>{user ? user.name[0] : <User size={18} />}</Link>
          <button type="button" className="icon-btn only-mobile mh-burger" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={24} /></button>
          <div className="only-desktop">
            {user ? <Dropdown trigger={o => <button className="user-pill" aria-expanded={o}><span className="avatar" style={{ width: 30, height: 30, borderRadius: 10, fontSize: 12 }}>{user.name[0]}</span><span>{user.name.split(' ')[0]}</span><ChevronDown size={15} /></button>}>
              <MenuItem as={Link} to="/account" icon={User}>My account</MenuItem><MenuItem as={Link} to="/orders" icon={Package}>Orders &amp; Enquiries</MenuItem><MenuItem as={Link} to="/wishlist" icon={Heart}>Wishlist</MenuItem>
              {isStaff && <><MenuSep /><MenuItem as={Link} to="/admin" icon={LayoutDashboard}>Admin dashboard</MenuItem></>}
              <MenuSep /><MenuItem icon={LogOut} danger onClick={logout}>Sign out</MenuItem></Dropdown>
              : <Link to="/login" className="btn btn-primary btn-sm">Sign in</Link>}
          </div>
        </div>
      </div>
      {!hideChrome && <div className="mobile-search container only-mobile"><SearchBar onDone={() => {}} /></div>}
    </header>

    <div className={`mm ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
      <div className="mm-scrim" onClick={() => setMenuOpen(false)} />
      <aside className="mm-panel" role="dialog" aria-label="Menu">
        <div className="mm-head"><Brand /><button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={22} /></button></div>
        {user ? <Link to="/account" className="mm-user"><span className="mm-av">{user.name[0]}</span><span><b>{user.name}</b><small>{user.email}</small></span><ChevronRight size={18} /></Link>
          : <div className="mm-auth"><Link to="/login" className="btn btn-primary">Sign in</Link><Link to="/register" className="btn btn-ghost">Create account</Link></div>}
        <nav className="mm-nav" aria-label="Menu">{NAV.map(([l, to], i) => { const I = NAV_ICON[i] || Gift; return <NavLink key={to} to={to} style={{ '--i': i }}><span className="mm-ic"><I size={19} /></span>{l}<ChevronRight size={17} /></NavLink>; })}</nav>
        <div className="mm-quick">
          <Link to="/orders"><Package size={20} />Orders</Link><Link to="/wishlist"><Heart size={20} />Wishlist{wishIds.length > 0 && <i>{wishIds.length}</i>}</Link><Link to="/cart"><ShoppingBag size={20} />Cart{cartCount > 0 && <i>{cartCount}</i>}</Link>
        </div>
        <div className="mm-foot">
          {isStaff && <Link to="/admin" className="mm-link"><LayoutDashboard size={18} />Admin dashboard</Link>}
          {s.phone && <a href={`tel:${s.phone}`} className="mm-link"><Phone size={18} />{s.phone}</a>}
          {s.supportEmail && <a href={`mailto:${s.supportEmail}`} className="mm-link"><Mail size={18} />{s.supportEmail}</a>}
          {user && <button type="button" className="mm-link mm-out" onClick={() => { setMenuOpen(false); logout(); }}><LogOut size={18} />Sign out</button>}
        </div>
      </aside>
    </div>

    <main id="main"><Outlet /></main>

    <footer className="site-footer">
      <div className="container ft">
        <div className="ft-top">
          <div className="ft-brand"><Brand light />
            <p>{s.tagline || 'Gifts. Vouchers. Possibilities.'} Premium digital gifting, rewards and experiences for people and teams.</p>
            {social.length > 0 && <div className="socials">{social.map(([k, I]) => <a key={k} href={s.social[k]} target="_blank" rel="noopener noreferrer" aria-label={k}><I size={18} /></a>)}</div>}
          </div>
          <div className="ft-cols">
            <div><h4>Shop</h4><Link to="/gift-cards">Gift cards</Link><Link to="/prepaid-cards">Prepaid cards</Link><Link to="/travel">Travel & experiences</Link><Link to="/benefits">Employee benefits</Link><Link to="/brands">Brands</Link></div>
            <div><h4>Company</h4><Link to="/about">About us</Link><Link to="/corporate">Corporate gifting</Link><Link to="/contact">Contact us</Link><Link to="/faqs">FAQs</Link></div>
            <div><h4>Legal</h4><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms & conditions</Link><Link to="/refund-policy">Refund policy</Link></div>
            <div className="ft-contact"><h4>Get in touch</h4>
              {s.supportEmail && <a href={`mailto:${s.supportEmail}`}><Mail size={16} />{s.supportEmail}</a>}
              {s.phone && <a href={`tel:${s.phone}`}><Phone size={16} />{s.phone}</a>}
              {s.address && <span><MapPin size={16} />{s.address}</span>}
              {s.hours && <small>{s.hours}</small>}
              <span className="secure"><ShieldCheck size={16} /> Payments verified securely</span>
            </div>
          </div>
        </div>
        <div className="ft-mark" aria-hidden="true">{s.siteName || 'GIFtora'}</div>
        <div className="ft-bar"><span>© {new Date().getFullYear()} {s.siteName}. All rights reserved.</span><nav aria-label="Legal"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/refund-policy">Refunds</Link></nav></div>
      </div>
    </footer>

    {s.whatsappChat && !hideChrome && <a className="wa-fab" href={`https://wa.me/${String(s.whatsappChat).replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><MessageCircle size={24} /></a>}

    {!hideChrome && <nav className="bottom-nav" aria-label="Primary">
      {BOTTOM.map(([label, to, Icon, end]) => <NavLink key={to} to={to} end={end} className="bn-item"><span className="bn-ico"><Icon size={22} /></span><span>{label}</span></NavLink>)}
    </nav>}
  </div>;
}
