import { getSessionFromReq, getStorageMode } from '../../lib/storageAdapter.js';
import { sendJson } from '../../lib/httpHelpers.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  const session = getSessionFromReq(req);
  const mode = getStorageMode();
  if (!session) {
    return sendJson(res, 200, { authenticated: false, mode });
  }
  return sendJson(res, 200, { authenticated: true, username: session.username, mode });
}
