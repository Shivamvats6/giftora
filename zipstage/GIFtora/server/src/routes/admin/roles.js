import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User, Role } from '../../models/index.js';
import { requirePerm, clearRoleCache } from '../../middleware/auth.js';
import { check, passwordRule } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/async.js';
import { HttpError, bad, notFound } from '../../utils/http.js';
import { PERMISSIONS, ALL } from '../../config/permissions.js';
import { audit } from '../../services/audit.js';
import { slugify } from '../../utils/helpers.js';

const r = Router();
const guard = requirePerm('roles.manage');

r.get('/roles', guard, asyncHandler(async (req, res) => {
  const roles = await Role.find().sort('createdAt').lean();
  const counts = await User.aggregate([{ $match: { role: { $ne: 'customer' } } }, { $group: { _id: '$role', n: { $sum: 1 } } }]).catch(() => []);
  const m = Object.fromEntries(counts.map(c => [c._id, c.n]));
  res.json({ roles: roles.map(x => ({ ...x, staffCount: m[x.key] || 0 })), permissions: PERMISSIONS.map(([key, label]) => ({ key, label })) });
}));
const cleanPerms = p => (Array.isArray(p) ? p : []).filter(x => ALL.includes(x));
r.post('/roles', guard, asyncHandler(async (req, res) => {
  const b = check(req.body, { name: { required: true, max: 60, label: 'Role name' }, description: { max: 200 } });
  const key = slugify(b.name);
  if (!key || ['admin', 'customer'].includes(key)) throw bad('Choose a different role name');
  const role = await Role.create({ key, name: b.name, description: b.description, permissions: cleanPerms(req.body.permissions) });
  clearRoleCache(); await audit(req, 'roles.create', 'Role', role._id, `Created role ${role.name}`);
  res.status(201).json(role);
}));
r.put('/roles/:id', guard, asyncHandler(async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) throw notFound('Role not found');
  if (role.key === 'admin') throw bad('The Super Admin role cannot be changed');
  if (req.body.name) role.name = String(req.body.name).slice(0, 60);
  if (req.body.description !== undefined) role.description = String(req.body.description).slice(0, 200);
  if (req.body.permissions) role.permissions = cleanPerms(req.body.permissions);
  await role.save(); clearRoleCache();
  await audit(req, 'roles.update', 'Role', role._id, `Updated permissions for role ${role.name}`, { permissions: role.permissions });
  res.json(role);
}));
r.delete('/roles/:id', guard, asyncHandler(async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) throw notFound('Role not found');
  if (role.system) throw bad('Built-in roles cannot be deleted');
  if (await User.exists({ role: role.key })) throw bad('Move staff to another role before deleting this one');
  await role.deleteOne(); clearRoleCache();
  await audit(req, 'roles.delete', 'Role', role._id, `Deleted role ${role.name}`);
  res.json({ message: 'Deleted' });
}));

// ---- Staff accounts ----
r.get('/staff', guard, asyncHandler(async (req, res) => res.json(await User.find({ role: { $ne: 'customer' } }).select('-wishlist -addresses').sort('createdAt').lean())));
r.post('/staff', guard, asyncHandler(async (req, res) => {
  const b = check(req.body, { name: { required: true, max: 100, label: 'Name' }, email: { type: 'email', required: true, label: 'Email' }, password: passwordRule, role: { required: true, label: 'Role' } });
  if (b.role === 'customer' || !(await Role.exists({ key: b.role }))) throw bad('Choose a valid role');
  if (await User.exists({ email: b.email })) throw new HttpError(409, 'This email is already registered');
  const u = await User.create({ name: b.name, email: b.email, role: b.role, password: await bcrypt.hash(b.password, 12), emailVerified: true });
  await audit(req, 'staff.create', 'Staff', u._id, `Created staff account ${u.email} (${u.role})`);
  res.status(201).json({ _id: u._id, name: u.name, email: u.email, role: u.role, isActive: u.isActive });
}));
r.patch('/staff/:id', guard, asyncHandler(async (req, res) => {
  const u = await User.findOne({ _id: req.params.id, role: { $ne: 'customer' } }).select('+password');
  if (!u) throw notFound('Staff member not found');
  const isSelf = String(u._id) === String(req.user._id);
  if (req.body.role && req.body.role !== u.role) {
    if (isSelf) throw bad('You cannot change your own role');
    if (req.body.role === 'customer' || !(await Role.exists({ key: req.body.role }))) throw bad('Choose a valid role');
    u.role = req.body.role;
  }
  if (typeof req.body.isActive === 'boolean') { if (isSelf && !req.body.isActive) throw bad('You cannot disable your own account'); u.isActive = req.body.isActive; }
  if (req.body.name) u.name = String(req.body.name).slice(0, 100);
  if (req.body.password) { check(req.body, { password: passwordRule }); u.password = await bcrypt.hash(req.body.password, 12); u.passwordChangedAt = new Date(); }
  await u.save();
  if (u.role !== 'admin' && !(await User.exists({ role: 'admin', isActive: true }))) { throw bad('At least one active Super Admin is required'); }
  await audit(req, 'staff.update', 'Staff', u._id, `Updated staff account ${u.email}`);
  res.json({ _id: u._id, name: u.name, email: u.email, role: u.role, isActive: u.isActive });
}));
export default r;
