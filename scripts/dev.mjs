// Local development server: http://localhost:8765 (no build step). Writes the narration index, then serves public/.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { narrationLines, keyOf, LANG } from './lines.mjs';

const ROOT = path.resolve('public'), PORT = +(process.env.PORT || 8765);
if (!fs.existsSync(path.join(ROOT, 'config.js'))) {
  fs.copyFileSync(path.join(ROOT, 'config.example.js'), path.join(ROOT, 'config.js'));
  console.log('Created public/config.js from config.example.js. Put your Supabase URL and publishable key in it, then run npm run dev again.');
  process.exit(1);
}
fs.mkdirSync(path.join(ROOT, 'audio'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'audio', 'index.json'), JSON.stringify(narrationLines().map(t => `${LANG}/${keyOf(t)}`)));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log(`EazyBee dev server: http://localhost:${PORT}  (Ctrl+C to stop)`));
