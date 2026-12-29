import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { bad } from '../utils/http.js';

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads');
export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

function detect(buf) {
  const h = buf.subarray(0, 16);
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return 'jpg';
  if (h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (h.subarray(0, 4).toString() === 'RIFF' && h.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (h.subarray(0, 3).toString() === 'GIF') return 'gif';
  if (h[0] === 0 && h[1] === 0 && h[2] === 1 && h[3] === 0) return 'ico';
  const head = buf.subarray(0, 1024).toString('utf8').trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) {
    const full = buf.toString('utf8').toLowerCase();
    if (/<script|javascript:|\son\w+\s*=|<foreignobject|<iframe|<!entity/.test(full)) throw bad('This SVG contains unsafe content');
    return 'svg';
  }
  return null;
}

/** Validates the real file type from its bytes (not the filename) and stores it under a random name. */
export async function saveUpload(file) {
  if (!file) throw bad('Choose an image file');
  const kind = detect(file.buffer);
  if (!kind) throw bad('Only JPG, PNG, WebP, GIF, ICO or SVG images are allowed');
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${kind}`;
  await fs.writeFile(path.join(UPLOAD_DIR, filename), file.buffer);
  return { url: '/uploads/' + filename, filename, size: file.size, type: kind };
}
