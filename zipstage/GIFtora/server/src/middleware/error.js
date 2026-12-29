import { env } from '../config/env.js';

export const notFoundHandler = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl.split('?')[0]}` });

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors || {}).map(e => e.message).join(', ') || message; }
  else if (err.name === 'CastError') { status = 400; message = `Invalid ${err.path || 'value'}`; }
  else if (err.code === 11000) { status = 409; const f = Object.keys(err.keyPattern || {})[0]; message = f ? `This ${f} is already in use` : 'This record already exists'; }
  else if (err.name === 'MulterError') { status = 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB)' : err.message; }
  else if (err.type === 'entity.too.large') { status = 413; message = 'Request is too large'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid JSON body'; }
  else if (err.message === 'Not allowed by CORS') { status = 403; }
  if (status >= 500) { console.error(`[error] ${req.method} ${req.originalUrl}`, err); if (env.isProd) message = 'Something went wrong. Please try again.'; }
  res.status(status).json({ message, ...(err.extra || {}) });
}
