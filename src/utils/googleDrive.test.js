import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  findOrCreateBackupFolder,
  readLiveLedgerFromDrive,
  saveLiveLedgerToDrive,
} from './googleDrive.js';

describe('googleDrive API v3 helper', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('finds existing FineLedger_Backups folder or creates one', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ files: [{ id: 'folder-123', name: 'FineLedger_Backups' }] }),
    });

    const folderId = await findOrCreateBackupFolder('tok-abc');
    expect(folderId).toBe('folder-123');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('saves live ledger and daily backup snapshot to Google Drive', async () => {
    globalThis.fetch = vi
      .fn()
      // findOrCreateBackupFolder
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ files: [{ id: 'folder-123', name: 'FineLedger_Backups' }] }),
      })
      // findFileInFolder(live) -> not found
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ files: [] }),
      })
      // uploadJsonToDrive(live) -> POST
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: 'file-live', name: 'fine-ledger-live.json' }),
      })
      // findFileInFolder(daily) -> found
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ files: [{ id: 'file-daily', name: 'fine-ledger-backup-today.json' }] }),
      })
      // uploadJsonToDrive(daily) -> PATCH
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: 'file-daily', name: 'fine-ledger-backup-today.json' }),
      });

    const res = await saveLiveLedgerToDrive(
      'tok-abc',
      { customers: [], transactions: [] },
      { includeDailySnapshot: true }
    );
    expect(res.folderId).toBe('folder-123');
    expect(res.liveFile.id).toBe('file-live');
    expect(res.backupFile.id).toBe('file-daily');
  });

  it('reads live ledger JSON from Google Drive when present', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ files: [{ id: 'folder-123', name: 'FineLedger_Backups' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ files: [{ id: 'file-live', name: 'fine-ledger-live.json' }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ customers: [{ id: 'c1', name: 'Ram' }], transactions: [] }),
      });

    const res = await readLiveLedgerFromDrive('tok-abc');
    expect(res.exists).toBe(true);
    expect(res.data.customers[0].name).toBe('Ram');
  });
});
