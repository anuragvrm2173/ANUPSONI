import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const MASTER_PASSWORD = process.env.LEDGER_MASTER_PASSWORD || '9984750136';
export const DEFAULT_USERNAME = 'admin';

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}

function timingSafeTextEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf-8');
  const bufB = Buffer.from(String(b), 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyMasterPassword(candidate) {
  if (typeof candidate !== 'string' || candidate.length === 0) return false;
  return timingSafeTextEqual(candidate, MASTER_PASSWORD);
}

function verifyPasswordHash(password, salt, expectedHash) {
  if (typeof password !== 'string' || password.length === 0) return false;
  const computed = hashPassword(password, salt);
  return timingSafeTextEqual(computed, expectedHash);
}

export function ensureAuthFile(authFilePath) {
  const dir = path.dirname(authFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(authFilePath)) {
    const salt = crypto.randomBytes(16).toString('hex');
    const initial = {
      username: DEFAULT_USERNAME,
      passwordSalt: salt,
      passwordHash: hashPassword(MASTER_PASSWORD, salt),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(authFilePath, JSON.stringify(initial, null, 2), 'utf-8');
  }
}

export function readAuthRecord(authFilePath) {
  ensureAuthFile(authFilePath);
  return JSON.parse(fs.readFileSync(authFilePath, 'utf-8'));
}

export function writeAuthRecord(authFilePath, record) {
  ensureAuthFile(authFilePath);
  const temp = `${authFilePath}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(record, null, 2), 'utf-8');
  fs.renameSync(temp, authFilePath);
}

export function verifyLogin(authFilePath, { username = '', password = '', masterOnly = false }) {
  const record = readAuthRecord(authFilePath);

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

  if (!timingSafeTextEqual(trimmedUser, record.username)) {
    return { ok: false, error: 'Username ya Password galat hai.' };
  }

  if (verifyPasswordHash(password, record.passwordSalt, record.passwordHash)) {
    return { ok: true, username: record.username, usedMaster: false };
  }

  if (verifyMasterPassword(password)) {
    return { ok: true, username: record.username, usedMaster: true };
  }

  return { ok: false, error: 'Username ya Password galat hai.' };
}

export function changeCredentials(
  authFilePath,
  { currentOrMasterPassword = '', newUsername = '', newPassword = '' }
) {
  const record = readAuthRecord(authFilePath);

  const authorized =
    verifyPasswordHash(currentOrMasterPassword, record.passwordSalt, record.passwordHash) ||
    verifyMasterPassword(currentOrMasterPassword);

  if (!authorized) {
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
    nextHash = hashPassword(newPassword, nextSalt);
  }

  const updated = {
    username: trimmedUsername,
    passwordSalt: nextSalt,
    passwordHash: nextHash,
    updatedAt: new Date().toISOString(),
  };

  writeAuthRecord(authFilePath, updated);
  return { ok: true, username: updated.username };
}
