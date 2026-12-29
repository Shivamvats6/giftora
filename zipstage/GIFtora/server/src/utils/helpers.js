export const escapeRegex = s => String(s ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const slugify = s => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
export const uniqueSuffix = () => Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 4);
export const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || ''));
export const pick = (o, keys) => Object.fromEntries(keys.filter(k => o && o[k] !== undefined).map(k => [k, o[k]]));
export const clientIp = req => req.ip || req.socket?.remoteAddress || '';

/** Normalises a phone number to digits with country code (no +). Returns '' if it cannot be valid. */
export function normalizePhone(input, defaultCc = '91') {
  let d = String(input || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = defaultCc + d.slice(1);
  else if (d.length <= 10) d = defaultCc + d;
  return /^\d{10,15}$/.test(d) ? d : '';
}

export async function paginate(Model, filter, { page = 1, limit = 20, sort = '-createdAt', select, populate, lean = true } = {}) {
  page = Math.max(1, parseInt(page) || 1);
  limit = Math.min(200, Math.max(1, parseInt(limit) || 20));
  const total = await Model.countDocuments(filter);
  let q = Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
  if (select) q = q.select(select);
  if (populate) q = q.populate(populate);
  if (lean) q = q.lean();
  const items = await q;
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}
