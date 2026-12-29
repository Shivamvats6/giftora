import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, default: 'customer', index: true }, // customer | admin | any staff Role.key
  isActive: { type: Boolean, default: true },
  emailVerified: { type: Boolean, default: false },
  phoneVerified: { type: Boolean, default: false },
  wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  addresses: [{ label: String, line1: String, line2: String, city: String, state: String, pincode: String }],
  resetTokenHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
  passwordChangedAt: Date,
  lastLoginAt: Date,
  notificationsSeenAt: Date,
}, { timestamps: true });
// Phone numbers are unique only when present.
userSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' } } });
export const User = model('User', userSchema);

export const Role = model('Role', new Schema({
  key: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  description: String,
  permissions: [String],
  system: { type: Boolean, default: false },
}, { timestamps: true }));
