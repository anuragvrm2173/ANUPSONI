import {
  getSessionFromReq,
  getStorageMode,
  readLedgerStore,
  writeLedgerStore,
} from '../lib/storageAdapter.js';
import { sendJson, readJsonBody } from '../lib/httpHelpers.js';

export default async function handler(req, res) {
  const session = getSessionFromReq(req);
  if (!session) {
    return sendJson(res, 401, { error: 'Authentication required' });
  }

  const mode = getStorageMode();

  if (req.method === 'GET') {
    try {
      const data = await readLedgerStore();
      return sendJson(res, 200, { mode, data });
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to read ledger data', details: err.message });
    }
  }

  if (req.method === 'PUT') {
    try {
      const payload = await readJsonBody(req);
      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.customers) || !Array.isArray(payload.transactions)) {
        return sendJson(res, 400, { error: 'Invalid ledger payload' });
      }
      await writeLedgerStore(payload);
      return sendJson(res, 200, { ok: true, mode, savedAt: new Date().toISOString() });
    } catch (err) {
      return sendJson(res, 400, { error: 'Failed to save ledger data', details: err.message });
    }
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
}
