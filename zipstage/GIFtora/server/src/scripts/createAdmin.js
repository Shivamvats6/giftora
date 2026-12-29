// Usage: npm run create-admin -- "Name" admin@example.com 'StrongPassw0rd'
import { assertEnv } from '../config/env.js';
assertEnv();
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/index.js';
import { ensureDefaults } from '../services/bootstrap.js';

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password || password.length < 8) { console.error('Usage: npm run create-admin -- "Name" email password(8+ chars)'); process.exit(1); }
await connectDB(); await ensureDefaults();
const hash = await bcrypt.hash(password, 12);
const u = await User.findOne({ email: email.toLowerCase() });
if (u) { u.role = 'admin'; u.password = hash; u.name = name; u.isActive = true; u.passwordChangedAt = new Date(); await u.save(); console.log('Updated existing user to Super Admin:', email); }
else { await User.create({ name, email, password: hash, role: 'admin', emailVerified: true }); console.log('Created Super Admin:', email); }
await mongoose.disconnect();
