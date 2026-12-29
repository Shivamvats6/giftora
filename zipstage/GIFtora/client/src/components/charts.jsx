import { useMemo, useState } from 'react';
import { compact, money } from '../lib/format';

/** Lightweight SVG charts (no chart library). Colours follow the brand palette. */
export const CHART_COLORS = ['#7045E8', '#FF873B', '#A78BFA', '#12A05C', '#2563EB', '#D92D4B', '#858197'];

export function AreaChart({ data, x = 'date', y = 'revenue', height = 220, format = money, color = '#7045E8' }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = height, pad = { l: 44, r: 12, t: 14, b: 26 };
  const { pts, max, ticks } = useMemo(() => {
    const vals = data.map(d => Number(d[y]) || 0); let max = Math.max(...vals, 1);
    const step = Math.pow(10, Math.floor(Math.log10(max))); max = Math.ceil(max / step) * step;
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const pts = vals.map((v, i) => [pad.l + (data.length < 2 ? iw / 2 : (i / (data.length - 1)) * iw), pad.t + ih - (v / max) * ih, v]);
    return { pts, max, ticks: [0, .25, .5, .75, 1].map(t => ({ v: max * t, y: pad.t + ih - t * ih })) };
  }, [data, y, H]);
  if (!data.length) return null;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${pts.at(-1)[0]},${H - pad.b} L${pts[0][0]},${H - pad.b} Z`;
  const gid = 'g' + color.replace('#', '');
  const labelEvery = Math.ceil(data.length / 6);
  return <div style={{ position: 'relative' }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Chart" onMouseLeave={() => setHover(null)} onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; let best = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - px) < Math.abs(pts[best][0] - px)) best = i; }); setHover(best); }} onTouchMove={e => { const t = e.touches[0]; const r = e.currentTarget.getBoundingClientRect(); const px = ((t.clientX - r.left) / r.width) * W; let best = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - px) < Math.abs(pts[best][0] - px)) best = i; }); setHover(best); }}>
      <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      {ticks.map((t, i) => <g key={i}><line x1={pad.l} x2={W - pad.r} y1={t.y} y2={t.y} stroke="#ECE9F4" strokeDasharray={i ? '3 4' : ''} /><text x={pad.l - 8} y={t.y + 4} textAnchor="end" fontSize="11" fill="#858197" fontFamily="Inter Variable, Inter, sans-serif">{compact(t.v)}</text></g>)}
      <path d={area} fill={`url(#${gid})`} /><path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => i % labelEvery === 0 && <text key={i} x={pts[i][0]} y={H - 6} textAnchor="middle" fontSize="11" fill="#858197" fontFamily="Inter Variable, Inter, sans-serif">{new Date(d[x]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</text>)}
      {hover !== null && <g><line x1={pts[hover][0]} x2={pts[hover][0]} y1={pad.t} y2={H - pad.b} stroke={color} strokeOpacity=".3" /><circle cx={pts[hover][0]} cy={pts[hover][1]} r="5" fill="#fff" stroke={color} strokeWidth="2.5" /></g>}
    </svg>
    {hover !== null && <div style={{ position: 'absolute', top: 0, left: `${(pts[hover][0] / W) * 100}%`, transform: `translateX(${pts[hover][0] > W * .7 ? '-100%' : '-10%'})`, background: '#171329', color: '#fff', borderRadius: 10, padding: '6px 10px', fontSize: 12.5, fontWeight: 600, pointerEvents: 'none', whiteSpace: 'nowrap' }}>{new Date(data[hover][x]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {format(pts[hover][2])}</div>}
  </div>;
}

export function BarChart({ data, x = 'date', y = 'customers', height = 160, color = '#FF873B' }) {
  const max = Math.max(...data.map(d => d[y]), 1);
  const gap = data.length > 20 ? 2 : 4;
  return <div style={{ display: 'flex', alignItems: 'flex-end', gap, height, paddingTop: 8 }} role="img" aria-label="Bar chart">{data.map((d, i) => <div key={i} title={`${d[x]}: ${d[y]}`} style={{ flex: 1, minWidth: 2, height: `${Math.max(3, (d[y] / max) * 100)}%`, background: d[y] ? color : '#EFECF7', borderRadius: '5px 5px 2px 2px', transition: 'height .4s' }} />)}</div>;
}

export function Donut({ data, size = 150, thickness = 22, center }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = (size - thickness) / 2, c = 2 * Math.PI * r; let off = 0;
  return <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Distribution"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EFECF7" strokeWidth={thickness} />
      {total > 0 && data.map((d, i) => { const len = (d.value / total) * c; const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color || CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={thickness} strokeDasharray={`${Math.max(len - 2, 0)} ${c}`} strokeDashoffset={-off} transform={`rotate(-90 ${size / 2} ${size / 2})`} />; off += len; return el; })}
      {center !== undefined && <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fontFamily="Manrope Variable, sans-serif" fontWeight="800" fontSize="22" fill="#211D32">{center}</text>}</svg>
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8, fontSize: 13.5, flex: 1, minWidth: 130 }}>{data.map((d, i) => <li key={i} className="row" style={{ gap: 8 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: d.color || CHART_COLORS[i % CHART_COLORS.length], flex: 'none' }} /><span style={{ flex: 1 }}>{d.label}</span><b className="num">{d.value}</b></li>)}</ul>
  </div>;
}

export function Sparkline({ values = [], color = '#7045E8', w = 90, h = 32 }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 3 - ((v - min) / (max - min || 1)) * (h - 6)}`).join(' ');
  return <svg width={w} height={h} aria-hidden="true"><polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
