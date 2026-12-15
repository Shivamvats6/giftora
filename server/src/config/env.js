import 'dotenv/config';

const e = process.env;
export const isProd = e.NODE_ENV === 'production';
const PLACEHOLDERS = ['replace-with-a-long-random-secret', 'changeme', 'secret', 'your-secret'];

const problems = [];
const warnings = [];

if (!e.MONGODB_URI) problems.push('MONGODB_URI is required (MongoDB Atlas connection string).');
if (!e.JWT_SECRET) problems.push('JWT_SECRET is required.');
else if (e.JWT_SECRET.length < 32 || PLACEHOLDERS.includes(e.JWT_SECRET.toLowerCase())) {
  (isProd ? problems : warnings).push('JWT_SECRET should be a random string of 32+ characters (run: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))").');
}
if (!e.SETTINGS_ENCRYPTION_KEY) {
  (isProd ? problems : warnings).push('SETTINGS_ENCRYPTION_KEY is not set. Falling back to a key derived from JWT_SECRET. Set a dedicated 32+ character key before storing live credentials.');
} else if (e.SETTINGS_ENCRYPTION_KEY.length < 32) {
  problems.push('SETTINGS_ENCRYPTION_KEY must be at least 32 characters.');
}
if (isProd && !e.CLIENT_URL) problems.push('CLIENT_URL is required in production (comma separated list of allowed origins).');

export function assertEnv() {
  warnings.forEach(w => console.warn('[env] warning:', w));
  if (problems.length) {
    console.error('\n[env] Invalid configuration:\n - ' + problems.join('\n - ') + '\n');
    process.exit(1);
  }
}

export const env = {
  port: Number(e.PORT) || 5000,
  mongoUri: e.MONGODB_URI,
  jwtSecret: e.JWT_SECRET || 'dev-only-insecure-secret-change-me-please-0000',
  encryptionKey: e.SETTINGS_ENCRYPTION_KEY || null,
  jwtExpires: e.JWT_EXPIRES_IN || '7d',
  clientUrls: (e.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim()).filter(Boolean),
  publicApiUrl: (e.PUBLIC_API_URL || `http://localhost:${Number(e.PORT) || 5000}`).replace(/\/$/, ''),
  dnsServers: (e.DNS_SERVERS ?? '8.8.8.8,1.1.1.1').split(',').map(s => s.trim()).filter(Boolean),
  adminEmail: e.ADMIN_EMAIL || 'admin@giftora.in',
  adminPassword: e.ADMIN_PASSWORD || '',
  trustProxy: e.TRUST_PROXY === '1' || e.TRUST_PROXY === 'true',
  isProd,
};
