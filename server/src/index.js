import { env, assertEnv } from './config/env.js';
assertEnv();
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { ensureDefaults } from './services/bootstrap.js';

connectDB()
  .then(ensureDefaults)
  .then(() => createApp().listen(env.port, () => console.log(`GIFtora API running on :${env.port}`)))
  .catch(e => { console.error('Startup failed:', e.message); process.exit(1); });
