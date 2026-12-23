#!/usr/bin/env node
/* ==========================================================================
   Minimal static file server for local development.

   Zero dependencies — the site is plain HTML/CSS/JS with no build step, so
   there is nothing to bundle and nothing to install.

     npm run dev            → http://localhost:4173
     npm run dev -- 8080    → a different port

   If you ever want hot reload, `npx vite` serves this directory as-is; no
   config is needed because index.html loads its scripts with plain tags.
   ========================================================================== */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.argv[2] || process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8'
};

function send(res, status, body, headers) {
  res.writeHead(status, Object.assign({
    'Cache-Control': 'no-store'          // always serve the file just saved
  }, headers || {}));
  res.end(body);
}

const server = http.createServer(function (req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, 'Method not allowed', { 'Content-Type': 'text/plain' });
  }

  const url = new URL(req.url, 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';

  // resolve inside ROOT, so ../ cannot escape the project directory
  const filePath = path.join(ROOT, path.normalize(pathname));
  if (!filePath.startsWith(ROOT + path.sep)) {
    return send(res, 403, 'Forbidden', { 'Content-Type': 'text/plain' });
  }

  fs.readFile(filePath, function (error, data) {
    if (error) {
      return send(res, error.code === 'ENOENT' ? 404 : 500,
        error.code === 'ENOENT' ? 'Not found' : 'Server error',
        { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    send(res, 200, req.method === 'HEAD' ? '' : data, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] ||
                      'application/octet-stream'
    });
  });
});

server.listen(PORT, function () {
  process.stdout.write('Rate calculator → http://localhost:' + PORT + '\n');
});

server.on('error', function (error) {
  if (error.code === 'EADDRINUSE') {
    process.stderr.write('Port ' + PORT + ' is already in use. Try: npm run dev -- 4174\n');
    process.exit(1);
  }
  throw error;
});
