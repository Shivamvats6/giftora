import { bad } from '../utils/http.js';
import { isEmail } from '../utils/helpers.js';

/**
 * Minimal declarative validation: check(body, { field: { type, required, min, max, enum, label } })
 * Returns a cleaned object containing only declared fields. Throws HttpError(400) with a readable message.
 */
export function check(input = {}, rules) {
  const out = {};
  for (const [field, r] of Object.entries(rules)) {
    let v = input[field];
    const label = r.label || field;
    if (typeof v === 'string') v = v.trim();
    if (v === undefined || v === null || v === '') {
      if (r.required) throw bad(`${label} is required`);
      if (r.default !== undefined) out[field] = r.default;
      continue;
    }
    switch (r.type || 'string') {
      case 'string': v = String(v); if (r.min && v.length < r.min) throw bad(`${label} must be at least ${r.min} characters`); if (v.length > (r.max || 2000)) throw bad(`${label} is too long`); break;
      case 'email': v = String(v).toLowerCase(); if (!isEmail(v)) throw bad(`Enter a valid ${label.toLowerCase()}`); break;
      case 'number': v = Number(v); if (!Number.isFinite(v)) throw bad(`${label} must be a number`); if (r.min !== undefined && v < r.min) throw bad(`${label} must be at least ${r.min}`); if (r.max !== undefined && v > r.max) throw bad(`${label} must be at most ${r.max}`); break;
      case 'boolean': v = v === true || v === 'true' || v === 1; break;
      case 'array': if (!Array.isArray(v)) throw bad(`${label} must be a list`); if (r.max && v.length > r.max) throw bad(`${label} has too many items`); break;
    }
    if (r.enum && !r.enum.includes(v)) throw bad(`${label} is not valid`);
    if (r.pattern && !r.pattern.test(v)) throw bad(r.message || `${label} is not valid`);
    out[field] = v;
  }
  return out;
}
export const passwordRule = { type: 'string', required: true, label: 'Password', min: 8, max: 128, pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/, message: 'Password must be at least 8 characters and include a letter and a number' };
