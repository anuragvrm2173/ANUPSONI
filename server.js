import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureLocalDataFile } from './lib/storageAdapter.js';
import healthHandler from './api/health.js';
import authStatusHandler from './api/auth/status.js';
import authLoginHandler from './api/auth/login.js';
import authLogoutHandler from './api/auth/logout.js';
import authChangeHandler from './api/auth/change.js';
import ledgerHandler from './api/ledger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DIST_DIR = path.join(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('API server running. Build frontend with `npm run build` or run `npm run dev`.');
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath);
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

const API_ROUTES = {
  '/api/health': healthHandler,
  '/api/auth/status': authStatusHandler,
  '/api/auth/login': authLoginHandler,
  '/api/auth/logout': authLogoutHandler,
  '/api/auth/change': authChangeHandler,
  '/api/ledger': ledgerHandler,
};

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const handler = API_ROUTES[urlPath];
  if (handler) {
    return handler(req, res);
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  ensureLocalDataFile();
  console.log(`Gold & Silver Wholesale Ledger running at http://localhost:${PORT}`);
});
