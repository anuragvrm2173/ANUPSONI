import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  MASTER_PASSWORD,
  DEFAULT_USERNAME,
  verifyLogin,
  changeCredentials,
} from './authStore.js';

describe('authStore authentication & master password', () => {
  let tmpDir;
  let authFile;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-auth-test-'));
    authFile = path.join(tmpDir, 'auth.json');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('logs in with default admin + master password 9984750136', () => {
    expect(MASTER_PASSWORD).toBe('9984750136');
    const res = verifyLogin(authFile, {
      username: DEFAULT_USERNAME,
      password: MASTER_PASSWORD,
    });
    expect(res.ok).toBe(true);
    expect(res.username).toBe('admin');

    const bad = verifyLogin(authFile, { username: 'admin', password: 'wrong' });
    expect(bad.ok).toBe(false);
  });

  it('changes username and password using current or master password and keeps master password working', () => {
    const changed = changeCredentials(authFile, {
      currentOrMasterPassword: MASTER_PASSWORD,
      newUsername: 'anupsoni',
      newPassword: 'shop1234',
    });
    expect(changed.ok).toBe(true);
    expect(changed.username).toBe('anupsoni');

    // Old username fails
    expect(verifyLogin(authFile, { username: 'admin', password: 'shop1234' }).ok).toBe(false);
    // New username + new password works
    expect(verifyLogin(authFile, { username: 'anupsoni', password: 'shop1234' }).ok).toBe(true);
    // New username + Master Password still works
    expect(verifyLogin(authFile, { username: 'anupsoni', password: MASTER_PASSWORD }).ok).toBe(true);
    // Master-only recovery works even if username forgotten
    const recovery = verifyLogin(authFile, { password: MASTER_PASSWORD, masterOnly: true });
    expect(recovery.ok).toBe(true);
    expect(recovery.username).toBe('anupsoni');
  });

  it('rejects credential changes with wrong current/master password', () => {
    const res = changeCredentials(authFile, {
      currentOrMasterPassword: 'invalid',
      newUsername: 'hacker',
      newPassword: '123',
    });
    expect(res.ok).toBe(false);
  });
});
