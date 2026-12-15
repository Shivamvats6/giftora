import { Link } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { mediaUrl } from '../lib/api';
import { useApp } from '../context/AppContext';

export default function Brand({ to = '/', light, compact, tagline = true }) {
  const { settings: s } = useApp();
  const logo = s.logo ? mediaUrl(s.logo) : '';
  return <Link to={to} className={`brand ${light ? 'brand-light' : ''}`} aria-label={s.siteName}>
    {logo ? <img src={logo} alt={s.siteName} className="brand-logo" /> : <span className="brand-mark"><Gift size={20} strokeWidth={2.3} /></span>}
    {!logo && <span className="brand-text"><b>{s.siteName || 'GIFtora'}</b>{tagline && !compact && <small>{s.tagline}</small>}</span>}
  </Link>;
}
