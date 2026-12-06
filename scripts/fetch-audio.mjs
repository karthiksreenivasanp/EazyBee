// Downloads the pre-made narration clips from the public `tts` bucket into cache/tts2 (used by the APK build in CI).
// Needs only SUPABASE_URL. Missing clips are listed; run scripts/pregen-v2.mjs (needs the Sarvam key) to make them.
import fs from 'node:fs';
import path from 'node:path';
import { narrationLines, keyOf, LANG } from './lines.mjs';
const out = path.resolve('cache/tts2', LANG); fs.mkdirSync(out, { recursive: true });
const base = `${process.env.SUPABASE_URL}/storage/v1/object/public/tts/${LANG}`;
const todo = narrationLines().filter(t => !fs.existsSync(path.join(out, keyOf(t) + '.mp3')));
let ok = 0; const missing = [];
const q = [...todo];
await Promise.all(Array.from({ length: 8 }, async () => { while (q.length) { const t = q.shift(); const r = await fetch(`${base}/${keyOf(t)}.mp3`); if (r.ok) { fs.writeFileSync(path.join(out, keyOf(t) + '.mp3'), Buffer.from(await r.arrayBuffer())); ok++; } else missing.push(t); } }));
console.log(JSON.stringify({ downloaded: ok, already_had: narrationLines().length - todo.length, missing: missing.length }));
if (missing.length) { console.error('Missing clips (run pregen-v2.mjs):\n' + missing.slice(0, 20).join('\n')); process.exitCode = 1; }
