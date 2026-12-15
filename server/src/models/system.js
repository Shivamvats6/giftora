import mongoose from 'mongoose';
const { Schema, model } = mongoose;

/** Key/value store. Legacy flat keys (siteName, tagline...) and grouped docs (payment, email, ...) live side by side. */
export const Setting = model('Setting', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }, { timestamps: true }));

const otpSchema = new Schema({
  channel: { type: String, enum: ['email', 'phone'], required: true },
  target: { type: String, required: true },
  purpose: { type: String, default: 'register' },
  codeHash: { type: String, required: true, select: false },
  attempts: { type: Number, default: 0 },
  maxAttempts: { type: Number, default: 5 },
  expiresAt: { type: Date, required: true },
  consumedAt: Date,
  redeemedAt: Date,
  lastSentAt: { type: Date, default: Date.now },
  ip: String,
}, { timestamps: true });
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 }); // auto clean 1h after expiry
otpSchema.index({ channel: 1, target: 1, purpose: 1, createdAt: -1 });
export const Otp = model('Otp', otpSchema);

const logSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User' }, actorName: String, actorRole: String,
  action: { type: String, index: true }, entity: String, entityId: String, summary: String,
  meta: Schema.Types.Mixed, ip: String,
}, { timestamps: { createdAt: true, updatedAt: false } });
logSchema.index({ createdAt: -1 });
export const ActivityLog = model('ActivityLog', logSchema);

const waSchema = new Schema({
  direction: { type: String, enum: ['out', 'in'] },
  to: String, from: String, kind: String, event: String, template: String, text: String,
  waId: { type: String, index: true },
  status: { type: String, default: 'queued' }, error: String,
}, { timestamps: true });
waSchema.index({ createdAt: -1 });
export const WhatsAppMessage = model('WhatsAppMessage', waSchema);
