import jwt from 'jsonwebtoken';
import { User, Role } from '../models/index.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http.js';
import { DEFAULT_ROLES } from '../config/permissions.js';

export const signToken = u => jwt.sign({ id: u._id }, env.jwtSecret, { expiresIn: env.jwtExpires });

async function resolveUser(req) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return null;
  const data = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(data.id);
  if (!user || !user.isActive) throw new HttpError(401, 'Account unavailable');
  if (user.passwordChangedAt && data.iat * 1000 < user.passwordChangedAt.getTime() - 1000) throw new HttpError(401, 'Session expired. Please sign in again.');
  return user;
}

export async function protect(req, res, next) {
  try {
    const u = await resolveUser(req);
    if (!u) throw new HttpError(401, 'Please sign in to continue');
    req.user = u; next();
  } catch (e) { next(e instanceof HttpError ? e : new HttpError(401, 'Invalid or expired session')); }
}
export async function optionalAuth(req, res, next) {
  try { req.user = (await resolveUser(req)) || undefined; } catch { req.user = undefined; }
  next();
}

// ---- RBAC ----
let roleCache = { at: 0, map: new Map() };
export const clearRoleCache = () => { roleCache = { at: 0, map: new Map() }; };
async function permsFor(roleKey) {
  if (Date.now() - roleCache.at > 20_000) {
    const roles = await Role.find().lean();
    roleCache = { at: Date.now(), map: new Map(roles.map(r => [r.key, r.permissions])) };
  }
  return roleCache.map.get(roleKey) || DEFAULT_ROLES.find(r => r.key === roleKey)?.permissions || [];
}
export async function userPermissions(user) {
  if (!user || user.role === 'customer') return [];
  if (user.role === 'admin') return ['*'];
  return permsFor(user.role);
}
export const isStaff = u => !!u && u.role !== 'customer';

export function requireStaff(req, res, next) {
  if (!isStaff(req.user)) return next(new HttpError(403, 'Admin access required'));
  next();
}
export const adminOnly = requireStaff; // backwards compatible name

/** Role is always read from the database, never from the request. */
export const requirePerm = (...needed) => async (req, res, next) => {
  try {
    const perms = await userPermissions(req.user);
    if (perms.includes('*') || needed.some(p => perms.includes(p))) return next();
    next(new HttpError(403, 'You do not have permission to perform this action'));
  } catch (e) { next(e); }
};
