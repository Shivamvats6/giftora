import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function SectionHead({ title, subtitle, to, cta }) {
  return <div className="st-sechead"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{to && cta && <Link to={to} className="st-seelink">{cta}<ArrowRight size={16} /></Link>}</div>;
}
/** Snap carousel on phones, grid on desktop. `cols` is the desktop column count. */
export const Rail = ({ cols = 4, children, className = '' }) => <div className={`st-rail ${className}`} style={{ '--cols': cols }}>{children}</div>;
export const PageHead = ({ title, subtitle, children }) => <div className="st-pagehead"><div className="container"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}{children}</div></div>;

/** Plain text → paragraphs and headings. Blank line separates blocks; a block starting with "## " is a heading. */
export function Prose({ text }) {
  const blocks = String(text || '').trim().split(/\n{2,}/);
  return <div className="st-prose">{blocks.map((b, i) => {
    const lines = b.split('\n'); const out = [];
    if (lines[0].startsWith('## ')) { out.push(<h2 key="h">{lines[0].slice(3)}</h2>); lines.shift(); }
    if (lines.length) out.push(lines.every(l => /^[-•]\s/.test(l)) ? <ul key="u">{lines.map((l, j) => <li key={j}>{l.replace(/^[-•]\s/, '')}</li>)}</ul> : <p key="p">{lines.join('\n')}</p>);
    return <div key={i}>{out}</div>;
  })}</div>;
}
export function AuthShell({ title, subtitle, children, footer }) {
  return <div className="st-auth"><div className="st-auth-card"><h1>{title}</h1>{subtitle && <p className="muted">{subtitle}</p>}{children}{footer && <div className="st-auth-foot">{footer}</div>}</div></div>;
}
