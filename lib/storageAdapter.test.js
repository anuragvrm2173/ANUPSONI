import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getStorageMode,
  verifyLoginRequest,
  changeCredentialsRequest,
  getSessionFromReq,
  makeSessionCookie,
  SESSION_COOKIE_NAME,
} from './storageAdapter.js';

describe('storageAdapter Vercel browser-mode & stateless session cookies', () => {
  const origVercel = process.env.VERCEL;
  const origKvUrl = process.env.KV_REST_API_URL;
  const origUpstashUrl = process.env.UPSTASH_REDIS_REST_URL;

  beforeEach(() => {
    delete process.env.KV_REST_API_URL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    process.env.VERCEL = '1';
  });

  afterEach(() => {
    if (origVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = origVercel;
    if (origKvUrl !== undefined) process.env.KV_REST_API_URL = origKvUrl;
    if (origUpstashUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = origUpstashUrl;
  });

  it('detects browser mode on Vercel when no Redis env vars are configured', () => {
    expect(getStorageMode()).toBe('browser');
  });

  it('creates and verifies stateless HMAC session cookies', () => {
    const setCookie = makeSessionCookie('anupsoni');
    const tokenPair = setCookie.split(';')[0];
    const req = { headers: { cookie: tokenPair } };
    const sess = getSessionFromReq(req);
    expect(sess?.username).toBe('anupsoni');
    expect(tokenPair.startsWith(`${SESSION_COOKIE_NAME}=`)).toBe(true);
  });

  it('persists changed credentials via signed creds cookie in browser mode', async () => {
    const res = await changeCredentialsRequest(
      { headers: {} },
      {
        currentOrMasterPassword: '9984750136',
        newUsername: 'dukaan1',
        newPassword: 'mypassword',
      }
    );
    expect(res.ok).toBe(true);
    expect(res.cookies.length).toBe(2);

    const cookieHeader = res.cookies.map((c) => c.split(';')[0]).join('; ');
    const loginNew = await verifyLoginRequest(
      { headers: { cookie: cookieHeader } },
      { username: 'dukaan1', password: 'mypassword' }
    );
    expect(loginNew.ok).toBe(true);

    const loginMaster = await verifyLoginRequest(
      { headers: { cookie: cookieHeader } },
      { username: 'dukaan1', password: '9984750136' }
    );
    expect(loginMaster.ok).toBe(true);
  });
});
