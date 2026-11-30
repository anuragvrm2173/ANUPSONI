const DB_NAME = 'gold_silver_fine_ledger_db';
const DB_VERSION = 1;
const STORE_NAME = 'ledger_store';
const LEDGER_KEY = 'primary_ledger';
const LOCAL_CACHE_KEY = 'gold_silver_fine_ledger_cache_v1';
const LAST_BACKUP_KEY = 'gold_silver_last_backup_at';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function readPhoneLedger() {
  try {
    const db = await openDb();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(LEDGER_KEY);
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => reject(getReq.error);
    });
    if (result) return result;
  } catch {
    // Fallback to localStorage below
  }

  try {
    const cached = localStorage.getItem(LOCAL_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

export async function writePhoneLedger(data) {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore localStorage quota issues; IndexedDB below has higher quota
  }

  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(data, LEDGER_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
  } catch {
    // Ignore if IndexedDB blocked
  }
}

export function getLastBackupTimestamp() {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY) || '';
  } catch {
    return '';
  }
}

export function recordBackupTimestamp() {
  const now = new Date().toISOString();
  try {
    localStorage.setItem(LAST_BACKUP_KEY, now);
  } catch {
    // Ignore
  }
  return now;
}

export function downloadBackupFile(fullData) {
  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10)}_${String(now.getHours()).padStart(2, '0')}${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const filename = `fine-ledger-backup-${stamp}.json`;
  const blob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  const savedAt = recordBackupTimestamp();
  return { method: 'downloaded', filename, savedAt };
}

export async function shareBackupToPhone(fullData) {
  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 10)}_${String(now.getHours()).padStart(2, '0')}${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const filename = `fine-ledger-backup-${stamp}.json`;
  const jsonText = JSON.stringify(fullData, null, 2);

  if (typeof navigator !== 'undefined' && navigator.share && typeof File !== 'undefined') {
    try {
      const file = new File([jsonText], filename, { type: 'application/json' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Gold & Silver Fine Ledger Backup',
          text: `Ledger Backup (${now.toLocaleDateString()})`,
          files: [file],
        });
        const savedAt = recordBackupTimestamp();
        return { method: 'shared', filename, savedAt };
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { method: 'cancelled', filename };
      }
    }
  }

  return downloadBackupFile(fullData);
}
