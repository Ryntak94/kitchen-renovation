#!/usr/bin/env node
// Minimal static server for the site directory, so the print styles and
// relative paths behave exactly as they would when hosted.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', 'site');
const PORT = Number(process.env.PORT || 4173);
// .wasm must be served as application/wasm or the browser refuses to stream-
// compile it; .pck and .glb only need to arrive as bytes. Serving the Godot
// export locally from here is the point: same bytes as GitHub Pages, so a bug
// can never be "only on the host".
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.pck': 'application/octet-stream',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.png': 'image/png', '.woff2': 'font/woff2',
};

if (!fs.existsSync(path.join(ROOT, 'data.js'))) {
  console.error('site/data.js is missing. Run: node scripts/build.mjs');
  process.exit(1);
}

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
  // The 3D viewer imports the same modules the Node scripts do, so the lib
  // directory is served too. Nothing else outside site/ is.
  const file = rel.startsWith('scripts/lib/') && rel.endsWith('.mjs')
    ? path.join(ROOT, '..', rel)
    : path.join(ROOT, rel);
  const allowed = file.startsWith(ROOT) || file.startsWith(path.resolve(ROOT, '..', 'scripts', 'lib'));
  if (!allowed) { res.writeHead(403).end('Forbidden'); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
}).listen(PORT, () => {
  console.log(`Kitchen plan:  http://localhost:${PORT}`);
  console.log('Ctrl-C to stop.');
});
