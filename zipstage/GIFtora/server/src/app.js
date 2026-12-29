import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { env } from './config/env.js';
import { sanitize } from './middleware/sanitize.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiLimiter } from './routes/limiters.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import api from './routes/index.js';

export function createApp() {
  const app = express();
  if (env.trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true); // server-to-server calls, webhooks, curl
      if (env.clientUrls.includes(origin) || (!env.isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) return cb(null, true);
      cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '1mb', verify: (req, res, buf) => { req.rawBody = buf; } })); // rawBody is needed to verify webhook signatures
  app.use(sanitize);
  if (!env.isProd) app.use(morgan('dev'));
  // Uploaded files are served inert: no scripts, no sniffing.
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/uploads', (req, res, next) => { res.set({ 'Cross-Origin-Resource-Policy': 'cross-origin', 'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox", 'X-Content-Type-Options': 'nosniff' }); next(); }, express.static(UPLOAD_DIR, { maxAge: '7d', index: false }));
  app.use('/api', apiLimiter, api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
