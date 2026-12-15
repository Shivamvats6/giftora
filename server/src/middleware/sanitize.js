// Strips MongoDB operator injection ({"$gt": ""}, "a.b" keys) and null bytes from user input.
function clean(v, depth = 0) {
  if (depth > 12) return undefined;
  if (typeof v === 'string') return v.replace(/\0/g, '');
  if (Array.isArray(v)) return v.map(x => clean(x, depth + 1));
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, val] of Object.entries(v)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor') continue;
      out[k] = clean(val, depth + 1);
    }
    return out;
  }
  return v;
}
export function sanitize(req, res, next) {
  if (req.body) req.body = clean(req.body);
  if (req.query) { const q = clean(req.query); for (const k of Object.keys(req.query)) delete req.query[k]; Object.assign(req.query, q); }
  if (req.params) req.params = clean(req.params);
  next();
}
