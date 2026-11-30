import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { get as blobGet, put as blobPut } from '@vercel/blob';
import { DEFAULT_LEDGER_DATA } from '../src/utils/defaults.js';
import {
  MASTER_PASSWORD,
  DEFAULT_USERNAME,
  ensureAuthFile,
  readAuthRecord,
  writeAuthRecord,
} from '../authStore.js';

export const SESSION_COOKIE_NAME = 'ledger_session';
export const CREDS_COOKIE_NAME = 'ledger_creds';

const SESSION_SECRET =
  process.env.AUTH_SECRET ||
  crypto.createHash('sha256').update(`fine-ledger-secret:${MASTER_PASSWORD}`).digest('hex');

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'ledger.json');
const BACKUP_FILE = path.join(DATA_DIR, 'ledger.backup.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');

const CLOUD_LEDGER_KEY = 'fine_ledger:data';
const CLOUD_AUTH_KEY = 'fine_ledger:auth';
const BLOB_LEDGER_PATH = 'ledger/data.json';
const BLOB_AUTH_PATH = 'ledger/auth.json';

export function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  if (url && token) return { url: url.replace(/\/+$/, ''), token };
  return null;
}

export function hasBlobConfig() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function getCloudProvider() {
  if (getRedisConfig()) return 'redis';
  if (hasBlobConfig()) return 'blob';
  return null;
}

export function getStorageMode() {
  if (getCloudProvider()) return 'cloud';
  if (process.env.VERCEL) return 'browser';
  return 'local';
}

async function upstashCommand(cmdArray) {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error('Redis storage not configured');
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cmdArray),
  });
  if (!res.ok) {
    throw new Error(`Cloud storage error (${res.status})`);
  }
  const data = await res.json();
  return data.result;
}

async function readBlobJson(pathname) {
  try {
    const res = await blobGet(pathname, { access: 'private', useCache: false });
    if (!res || !res.stream) return null;
    const text = await new Response(res.stream).text();
    return text ? JSON.parse(text) : null;
  } catch (err) {
    if (err?.name === 'BlobNotFoundError' || err?.message?.toLowerCase().includes('not found')) {
      return null;
    }
    throw err;
  }
}

async function writeBlobJson(pathname, data) {
  await blobPut(pathname, JSON.stringify(data, null, 2), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
}

function hashPasswordWithSalt(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a), 'utf-8');
  const bufB = Buffer.from(String(b), 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyMasterPassword(candidate) {
  if (typeof candidate !== 'string' || candidate.length === 0) return false;
  return timingSafeEqualStr(candidate, MASTER_PASSWORD);
}

export function signPayload(payloadObj) {
  const b64 = Buffer.from(JSON.stringify(payloadObj), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

export function verifySignedPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(b64).digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return null;
  try {
    return JSON.parse(Buffer.from(b64, 'base64url').toString('utf-8'));
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function getSessionFromReq(req) {
  const cookies = parseCookies(req);
  const raw = cookies[SESSION_COOKIE_NAME];
  const payload = verifySignedPayload(raw);
  if (!payload || !payload.username) return null;
  if (payload.exp && Date.now() > payload.exp) return null;
  return payload;
}

export function makeSessionCookie(username) {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
  const token = signPayload({ username, exp });
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 3600}${secure}`;
}

export function makeClearSessionCookie() {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

export function makeCredsCookie(record) {
  const token = signPayload(record);
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${CREDS_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${365 * 24 * 3600}${secure}`;
}

function createDefaultAuthRecord() {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    username: DEFAULT_USERNAME,
    passwordSalt: salt,
    passwordHash: hashPasswordWithSalt(MASTER_PASSWORD, salt),
    updatedAt: new Date().toISOString(),
  };
}

export async function getAuthRecord(req) {
  const mode = getStorageMode();
  const provider = getCloudProvider();

  if (mode === 'cloud') {
    if (provider === 'redis') {
      const raw = await upstashCommand(['GET', CLOUD_AUTH_KEY]);
      if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw;
      const initial = createDefaultAuthRecord();
      await upstashCommand(['SET', CLOUD_AUTH_KEY, JSON.stringify(initial)]);
      return initial;
    }

    if (provider === 'blob') {
      const existing = await readBlobJson(BLOB_AUTH_PATH);
      if (existing) return existing;
      const initial = createDefaultAuthRecord();
      await writeBlobJson(BLOB_AUTH_PATH, initial);
      return initial;
    }
  }

  if (mode === 'browser') {
    const cookies = parseCookies(req);
    const fromCookie = verifySignedPayload(cookies[CREDS_COOKIE_NAME]);
    if (fromCookie && fromCookie.username && fromCookie.passwordHash) {
      return fromCookie;
    }
    return createDefaultAuthRecord();
  }

  ensureAuthFile(AUTH_FILE);
  return readAuthRecord(AUTH_FILE);
}

export async function verifyLoginRequest(req, { username = '', password = '', masterOnly = false }) {
  const record = await getAuthRecord(req);

  if (masterOnly) {
    if (verifyMasterPassword(password)) {
      return { ok: true, username: record.username, usedMaster: true };
    }
    return { ok: false, error: 'Invalid Master Password.' };
  }

  const trimmedUser = String(username).trim();
  if (!trimmedUser || !password) {
    return { ok: false, error: 'Username aur Password dono enter karein.' };
  }

  if (!timingSafeEqualStr(trimmedUser, record.username)) {
    return { ok: false, error: 'Username ya Password galat hai.' };
  }

  const computed = hashPasswordWithSalt(password, record.passwordSalt);
  if (timingSafeEqualStr(computed, record.passwordHash)) {
    return { ok: true, username: record.username, usedMaster: false };
  }

  if (verifyMasterPassword(password)) {
    return { ok: true, username: record.username, usedMaster: true };
  }

  return { ok: false, error: 'Username ya Password galat hai.' };
}

export async function changeCredentialsRequest(
  req,
  { currentOrMasterPassword = '', newUsername = '', newPassword = '' }
) {
  const record = await getAuthRecord(req);

  const validCurrent =
    typeof currentOrMasterPassword === 'string' &&
    currentOrMasterPassword.length > 0 &&
    timingSafeEqualStr(
      hashPasswordWithSalt(currentOrMasterPassword, record.passwordSalt),
      record.passwordHash
    );

  if (!validCurrent && !verifyMasterPassword(currentOrMasterPassword)) {
    return { ok: false, error: 'Current Password ya Master Password galat hai.' };
  }

  const trimmedUsername = String(newUsername).trim();
  if (!trimmedUsername) {
    return { ok: false, error: 'New Username khaali nahi ho sakta.' };
  }

  let nextSalt = record.passwordSalt;
  let nextHash = record.passwordHash;
  if (typeof newPassword === 'string' && newPassword.length > 0) {
    nextSalt = crypto.randomBytes(16).toString('hex');
    nextHash = hashPasswordWithSalt(newPassword, nextSalt);
  }

  const updated = {
    username: trimmedUsername,
    passwordSalt: nextSalt,
    passwordHash: nextHash,
    updatedAt: new Date().toISOString(),
  };

  const mode = getStorageMode();
  const provider = getCloudProvider();
  const extraCookies = [];

  if (mode === 'cloud') {
    if (provider === 'redis') {
      await upstashCommand(['SET', CLOUD_AUTH_KEY, JSON.stringify(updated)]);
    } else if (provider === 'blob') {
      await writeBlobJson(BLOB_AUTH_PATH, updated);
    }
  } else if (mode === 'browser') {
    extraCookies.push(makeCredsCookie(updated));
  } else {
    writeAuthRecord(AUTH_FILE, updated);
  }

  extraCookies.push(makeSessionCookie(updated.username));
  return { ok: true, username: updated.username, cookies: extraCookies };
}

export function ensureLocalDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_LEDGER_DATA, null, 2), 'utf-8');
  }
  ensureAuthFile(AUTH_FILE);
}

export async function readLedgerStore() {
  const mode = getStorageMode();
  const provider = getCloudProvider();

  if (mode === 'cloud') {
    if (provider === 'redis') {
      const raw = await upstashCommand(['GET', CLOUD_LEDGER_KEY]);
      if (!raw) return DEFAULT_LEDGER_DATA;
      return typeof raw === 'string' ? JSON.parse(raw) : raw;
    }
    if (provider === 'blob') {
      const existing = await readBlobJson(BLOB_LEDGER_PATH);
      if (existing) return existing;
      await writeBlobJson(BLOB_LEDGER_PATH, DEFAULT_LEDGER_DATA);
      return DEFAULT_LEDGER_DATA;
    }
  }

  if (mode === 'browser') {
    return null;
  }

  ensureLocalDataFile();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

export async function writeLedgerStore(payload) {
  const mode = getStorageMode();
  const provider = getCloudProvider();

  if (mode === 'cloud') {
    if (provider === 'redis') {
      await upstashCommand(['SET', CLOUD_LEDGER_KEY, JSON.stringify(payload)]);
      return { ok: true, mode, provider };
    }
    if (provider === 'blob') {
      await writeBlobJson(BLOB_LEDGER_PATH, payload);
      return { ok: true, mode, provider };
    }
  }

  if (mode === 'browser') {
    return { ok: true, mode };
  }

  ensureLocalDataFile();
  if (fs.existsSync(DATA_FILE)) {
    try {
      fs.copyFileSync(DATA_FILE, BACKUP_FILE);
    } catch {
      // Ignore backup copy errors
    }
  }
  const temp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(temp, DATA_FILE);
  return { ok: true, mode };
}
