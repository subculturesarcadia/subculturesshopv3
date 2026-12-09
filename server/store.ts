import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  OrderRecord,
  UnassignedSourcedItem,
} from '../src/domain/types';
import type { PendingCheckoutPayload } from './stripe';

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  orderNumber?: string;
  topic: string;
  message: string;
  createdAt: string;
}

export interface PersistedDatabase {
  orderSequence: number;
  adminPasswordHash: string | null; // scrypt salt:derivedHex
  orders: OrderRecord[];
  unassignedItems: UnassignedSourcedItem[];
  contactInquiries: ContactInquiry[];
  pendingCheckouts: PendingCheckoutPayload[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const PRIVATE_UPLOAD_DIR = path.resolve(DATA_DIR, 'private_uploads');
const DB_FILE = path.resolve(DATA_DIR, 'store.json');

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });
}

function defaultDb(): PersistedDatabase {
  return {
    orderSequence: 1000,
    adminPasswordHash: null,
    orders: [],
    unassignedItems: [],
    contactInquiries: [],
    pendingCheckouts: [],
  };
}

let cachedDb: PersistedDatabase | null = null;

export function loadDb(): PersistedDatabase {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    cachedDb = defaultDb();
    saveDb(cachedDb);
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    cachedDb = {
      orderSequence: typeof parsed.orderSequence === 'number' ? parsed.orderSequence : 1000,
      adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      unassignedItems: Array.isArray(parsed.unassignedItems) ? parsed.unassignedItems : [],
      contactInquiries: Array.isArray(parsed.contactInquiries) ? parsed.contactInquiries : [],
      pendingCheckouts: Array.isArray(parsed.pendingCheckouts) ? parsed.pendingCheckouts : [],
    };
    return cachedDb;
  } catch {
    cachedDb = defaultDb();
    saveDb(cachedDb);
    return cachedDb;
  }
}

export function saveDb(db: PersistedDatabase): void {
  ensureDirs();
  cachedDb = db;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

// --- Crypto & Auth Helpers ---

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyScryptPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function timingSafeStringMatch(input: string, secret: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateSecureToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function createAdminSessionToken(): { token: string; expiresAt: string } {
  const exp = Date.now() + 12 * 60 * 60 * 1000; // 12 hours
  const payload = Buffer.from(JSON.stringify({ sub: 'owner', exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return {
    token: `${payload}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyAdminSessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    return parsed.sub === 'owner' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function resolvePrivateUploadPath(storageKey: string): string | null {
  if (!storageKey || storageKey.includes('..') || storageKey.includes('/') || storageKey.includes('\\')) {
    return null;
  }
  const resolved = path.resolve(PRIVATE_UPLOAD_DIR, storageKey);
  if (!resolved.startsWith(PRIVATE_UPLOAD_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export function savePrivateImageBuffer(buffer: Buffer, mimeType: string): string {
  ensureDirs();
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  const ext = extMap[mimeType] ?? 'bin';
  const storageKey = `${crypto.randomUUID()}.${ext}`;
  const fullPath = resolvePrivateUploadPath(storageKey);
  if (!fullPath) {
    throw new Error('Invalid storage path');
  }
  fs.writeFileSync(fullPath, buffer);
  return storageKey;
}

export function deletePrivateImageFile(storageKey: string): { deleted: boolean; error?: string } {
  const fullPath = resolvePrivateUploadPath(storageKey);
  if (!fullPath) return { deleted: false, error: 'Invalid file key' };
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
    return { deleted: true };
  } catch (err) {
    return { deleted: false, error: err instanceof Error ? err.message : 'Delete failed' };
  }
}
