// Packs a built static site (dist/) into a single Cloudflare Pages _worker.js.
// Usage: node scripts/cf-worker-gen.mjs dist out/_worker.js
import fs from 'node:fs'; import path from 'node:path';
const root = process.argv[2], out = process.argv[3];
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gif':'image/gif','.ico':'image/x-icon'};
const files = {};
(function walk(d){ for (const n of fs.readdirSync(d)) { const p = path.join(d,n); if (fs.statSync(p).isDirectory()) walk(p); else {
  const rel = '/' + path.relative(root,p).split(path.sep).join('/'); const ext = path.extname(n);
  const bin = !/\.(html|js|css|svg|json)$/.test(n); const buf = fs.readFileSync(p);
  files[rel] = { t: types[ext] || 'application/octet-stream', b: bin ? 1 : 0, d: bin ? buf.toString('base64') : buf.toString('utf8') };
}}})(root);
const src = `const F = ${JSON.stringify(files)};
const cache = new Map();
function body(p, f) { if (!f.b) return f.d; let u = cache.get(p); if (!u) { const s = atob(f.d); u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); cache.set(p, u); } return u; }
export default { async fetch(req) {
  const url = new URL(req.url); let p = decodeURIComponent(url.pathname);
  if (p === '/' || p === '') p = '/index.html';
  let f = F[p]; if (!f && !p.includes('.')) { p = '/index.html'; f = F[p]; }
  if (!f) return new Response('Not found', { status: 404 });
  const h = { 'content-type': f.t, 'x-content-type-options': 'nosniff' };
  h['cache-control'] = p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (p.endsWith('.woff2') || p.endsWith('.woff')) h['access-control-allow-origin'] = '*';
  return new Response(req.method === 'HEAD' ? null : body(p, f), { headers: h });
} };
`;
fs.writeFileSync(out, src); console.log(Object.keys(files).length, 'files,', (src.length/1e6).toFixed(2), 'MB');
