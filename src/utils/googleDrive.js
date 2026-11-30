const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER_NAME = 'FineLedger_Backups';
const LIVE_FILENAME = 'fine-ledger-live.json';

const CLIENT_ID_STORAGE_KEY = 'fine_ledger_google_client_id';
const DRIVE_MODE_STORAGE_KEY = 'fine_ledger_drive_primary_enabled';
const DRIVE_TOKEN_SESSION_KEY = 'fine_ledger_drive_token_v1';
const LAST_DRIVE_SYNC_KEY = 'fine_ledger_last_drive_sync_at';

let gsiLoadPromise = null;

export function getSavedGoogleClientId() {
  const envId = import.meta?.env?.VITE_GOOGLE_CLIENT_ID || '';
  try {
    const stored = localStorage.getItem(CLIENT_ID_STORAGE_KEY) || '';
    return stored.trim() || envId.trim();
  } catch {
    return envId.trim();
  }
}

export function saveGoogleClientId(clientId) {
  try {
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, String(clientId || '').trim());
  } catch {
    // Ignore storage errors
  }
}

export function isDrivePrimaryEnabled() {
  try {
    return localStorage.getItem(DRIVE_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setDrivePrimaryEnabled(enabled) {
  try {
    localStorage.setItem(DRIVE_MODE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }
}

export function getLastDriveSyncTimestamp() {
  try {
    return localStorage.getItem(LAST_DRIVE_SYNC_KEY) || '';
  } catch {
    return '';
  }
}

export function recordDriveSyncTimestamp() {
  const now = new Date().toISOString();
  try {
    localStorage.setItem(LAST_DRIVE_SYNC_KEY, now);
  } catch {
    // Ignore
  }
  return now;
}

export function getStoredDriveSession() {
  try {
    const raw = sessionStorage.getItem(DRIVE_TOKEN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.accessToken || !parsed?.expiresAt) return null;
    if (Date.now() > parsed.expiresAt - 30000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredDriveSession(accessToken, expiresInSeconds = 3500) {
  const session = {
    accessToken,
    expiresAt: Date.now() + Number(expiresInSeconds || 3500) * 1000,
  };
  try {
    sessionStorage.setItem(DRIVE_TOKEN_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore
  }
  return session;
}

export function clearStoredDriveSession() {
  try {
    sessionStorage.removeItem(DRIVE_TOKEN_SESSION_KEY);
  } catch {
    // Ignore
  }
  setDrivePrimaryEnabled(false);
}

export function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Google Sign-In script load nahi ho paaya. Internet check karein.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

export async function requestDriveAccessToken(clientId, prompt = 'consent') {
  const trimmed = String(clientId || '').trim();
  if (!trimmed) {
    throw new Error('Pehle Google OAuth Client ID enter karein.');
  }

  await loadGoogleIdentityScript();
  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google Identity Services available nahi hai.');
  }

  return new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: trimmed,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp?.error || !resp?.access_token) {
          reject(new Error(resp?.error_description || resp?.error || 'Google Drive authorization cancelled.'));
          return;
        }
        const saved = saveStoredDriveSession(resp.access_token, resp.expires_in);
        resolve(saved.accessToken);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Google Sign-In popup blocked ya cancel ho gaya.'));
      },
    });

    tokenClient.requestAccessToken({ prompt });
  });
}

async function driveFetch(url, accessToken, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    throw new Error('DRIVE_TOKEN_EXPIRED');
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Drive error (${res.status}): ${errText || res.statusText}`);
  }
  return res;
}

export async function findOrCreateBackupFolder(accessToken) {
  const q = encodeURIComponent(
    `name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&spaces=drive`,
    accessToken
  );
  const data = await res.json();
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }

  const createRes = await driveFetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name',
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  const created = await createRes.json();
  return created.id;
}

export async function findFileInFolder(accessToken, folderId, filename) {
  const q = encodeURIComponent(
    `name='${filename}' and '${folderId}' in parents and trashed=false`
  );
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,size)&spaces=drive`,
    accessToken
  );
  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function listDriveBackups(accessToken) {
  const folderId = await findOrCreateBackupFolder(accessToken);
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false and mimeType!='application/vnd.google-apps.folder'`);
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&pageSize=30&fields=files(id,name,modifiedTime,size)`,
    accessToken
  );
  const data = await res.json();
  return { folderId, files: data.files || [] };
}

export async function uploadJsonToDrive(accessToken, folderId, filename, jsonObject) {
  const existing = await findFileInFolder(accessToken, folderId, filename);
  const metadata = existing
    ? { name: filename, mimeType: 'application/json' }
    : { name: filename, mimeType: 'application/json', parents: [folderId] };

  const boundary = `-------fineledger_${Date.now()}`;
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(jsonObject, null, 2)}\r\n` +
    `--${boundary}--`;

  const url = existing
    ? `https://www.googleapis.com/upload/drive/v3/files/${existing.id}?uploadType=multipart&fields=id,name,modifiedTime,size`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,size';

  const res = await driveFetch(url, accessToken, {
    method: existing ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  return res.json();
}

export async function downloadDriveFileJson(accessToken, fileId) {
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    accessToken
  );
  return res.json();
}

export async function readLiveLedgerFromDrive(accessToken) {
  const folderId = await findOrCreateBackupFolder(accessToken);
  const file = await findFileInFolder(accessToken, folderId, LIVE_FILENAME);
  if (!file) return { folderId, exists: false, data: null, file: null };
  const data = await downloadDriveFileJson(accessToken, file.id);
  return { folderId, exists: true, data, file };
}

export async function saveLiveLedgerToDrive(accessToken, ledgerData, { includeDailySnapshot = false } = {}) {
  const folderId = await findOrCreateBackupFolder(accessToken);
  const liveFile = await uploadJsonToDrive(accessToken, folderId, LIVE_FILENAME, ledgerData);

  let backupFile = null;
  if (includeDailySnapshot) {
    const today = new Date().toISOString().slice(0, 10);
    const snapshotName = `fine-ledger-backup-${today}.json`;
    backupFile = await uploadJsonToDrive(accessToken, folderId, snapshotName, ledgerData);
  }

  const syncedAt = recordDriveSyncTimestamp();
  return { folderId, liveFile, backupFile, syncedAt };
}

export async function createManualDriveBackup(accessToken, ledgerData) {
  const folderId = await findOrCreateBackupFolder(accessToken);
  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10)}_${String(now.getHours()).padStart(2, '0')}${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const backupName = `fine-ledger-backup-${stamp}.json`;
  const liveFile = await uploadJsonToDrive(accessToken, folderId, LIVE_FILENAME, ledgerData);
  const backupFile = await uploadJsonToDrive(accessToken, folderId, backupName, ledgerData);
  const syncedAt = recordDriveSyncTimestamp();
  return { folderId, liveFile, backupFile, syncedAt };
}
