import { getStorageMode } from '../lib/storageAdapter.js';
import { sendJson } from '../lib/httpHelpers.js';

export default function handler(req, res) {
  return sendJson(res, 200, { ok: true, mode: getStorageMode() });
}
