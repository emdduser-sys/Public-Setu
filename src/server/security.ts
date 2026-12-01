import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// In-memory random fallback for development when SESSION_SECRET is unset
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : EPHEMERAL_SECRET;
}

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage', 'private_uploads');

export function ensureStorageDir(subdir: string): string {
  const target = path.resolve(STORAGE_ROOT, subdir);
  if (!target.startsWith(STORAGE_ROOT + path.sep) && target !== STORAGE_ROOT) {
    throw new Error('Invalid storage directory path');
  }
  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }
  return target;
}

export function resolveSafeStoragePath(relativePath: string): string {
  const cleaned = relativePath.replace(/^\/+/, '');
  const resolved = path.resolve(STORAGE_ROOT, cleaned);
  if (!resolved.startsWith(STORAGE_ROOT + path.sep)) {
    throw new Error('Path traversal blocked');
  }
  return resolved;
}

// Password hashing with scrypt
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

// HMAC-signed session tokens (for password-authenticated sessions held in memory)
export interface TeamSessionPayload {
  uid: number;
  email: string;
  role: string;
  exp: number;
}

export function signTeamSessionToken(payload: Omit<TeamSessionPayload, 'exp'>, ttlSeconds = 8 * 3600): string {
  const fullPayload: TeamSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  return `ps_sess.${encoded}.${sig}`;
}

export function verifyTeamSessionToken(token: string): TeamSessionPayload | null {
  if (!token.startsWith('ps_sess.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TeamSessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// Short-lived signed file download tokens
export interface SignedFileTokenPayload {
  kind: 'complaint' | 'waste' | 'partner';
  attachmentId: number;
  userId: number;
  disposition: 'inline' | 'attachment';
  exp: number;
}

export function signFileDownloadToken(
  payload: Omit<SignedFileTokenPayload, 'exp'>,
  ttlSeconds = 300,
): string {
  const full: SignedFileTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(`file:${encoded}`).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyFileDownloadToken(token: string): SignedFileTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`file:${encoded}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedFileTokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// Magic-byte validation for JPG / JPEG / PNG / PDF
export interface ValidatedFile {
  detectedMime: 'image/jpeg' | 'image/png' | 'application/pdf';
  extension: '.jpg' | '.png' | '.pdf';
}

export function validateMagicBytes(buffer: Buffer, originalName: string): ValidatedFile | null {
  if (!buffer || buffer.length < 8) return null;
  const ext = path.extname(originalName).toLowerCase();

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    if (ext === '.jpg' || ext === '.jpeg' || ext === '') {
      return { detectedMime: 'image/jpeg', extension: '.jpg' };
    }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.subarray(0, 8).equals(pngSig)) {
    if (ext === '.png' || ext === '') {
      return { detectedMime: 'image/png', extension: '.png' };
    }
  }

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    if (ext === '.pdf' || ext === '') {
      return { detectedMime: 'application/pdf', extension: '.pdf' };
    }
  }

  return null;
}

export function sanitizeFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 120) || 'attachment';
}

// Generate unpredictable non-sequential reference codes
export function generateReferenceCode(prefix: string): string {
  const year = new Date().getFullYear();
  const randomPart = crypto.randomBytes(5).toString('hex').toUpperCase();
  return `PS-${prefix}-${year}-${randomPart}`;
}

// Sliding window in-memory rate limiter
interface RateEntry {
  count: number;
  resetAt: number;
}
const rateStore = new Map<string, RateEntry>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const existing = rateStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
