import {
  verifyLoginRequest,
  makeSessionCookie,
  getStorageMode,
} from '../../lib/storageAdapter.js';
import { sendJson, readJsonBody } from '../../lib/httpHelpers.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  try {
    const payload = await readJsonBody(req);
    const result = await verifyLoginRequest(req, payload || {});
    if (!result.ok) {
      return sendJson(res, 401, { ok: false, error: result.error });
    }
    return sendJson(
      res,
      200,
      {
        ok: true,
        username: result.username,
        usedMaster: result.usedMaster,
        mode: getStorageMode(),
      },
      [makeSessionCookie(result.username)]
    );
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message });
  }
}
