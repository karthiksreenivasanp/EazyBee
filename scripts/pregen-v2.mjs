// Pre-makes Prof. Hexa's lesson audio (English) so classes play instantly and offline.
// Saves to cache/tts2/<lang>/<key>.mp3 (bundled in the APK) and uploads to the public `tts` bucket (same keys the app uses).
// Needs SARVAM_API_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY in the environment (server side only).
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { narrationLines, keyOf as key, LANG, SPEAKER, PACE } from './lines.mjs';

const lines = new Set(narrationLines());
const out = path.resolve('cache/tts2', LANG); fs.mkdirSync(out, { recursive: true });
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const todo = [...lines].filter(t => !fs.existsSync(path.join(out, key(t) + '.mp3')));
console.log('lines', lines.size, 'to make', todo.length);
let made = 0, failed = 0, bytes = 0;
async function one(t) {
  for (let a = 1; a <= 4; a++) {
    const r = await fetch('https://api.sarvam.ai/text-to-speech', { method: 'POST', headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: t.trim(), language_code: LANG, model: 'bulbul:v4-flash', speaker: SPEAKER, pitch: 0.1, pace: PACE, speech_sample_rate: 22050, enable_preprocessing: true, output_audio_codec: 'mp3' }) });
    if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 800 * a)); continue; }
    const j = await r.json(); if (!r.ok || !j.audios) throw new Error(r.status + ' ' + JSON.stringify(j).slice(0, 120));
    const buf = Buffer.from(j.audios.join(''), 'base64');
    fs.writeFileSync(path.join(out, key(t) + '.mp3'), buf); bytes += buf.length;
    const { error } = await sb.storage.from('tts').upload(`${LANG}/${key(t)}.mp3`, buf, { contentType: 'audio/mpeg', upsert: true });
    if (error) throw new Error('upload ' + error.message);
    return;
  }
  throw new Error('gave up');
}
const q = [...todo];
await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const t = q.shift(); try { await one(t); made++; } catch (e) { failed++; console.error('FAIL', t.slice(0, 40), e.message); } } }));
const all = fs.readdirSync(out).filter(f => f.endsWith('.mp3'));
console.log(JSON.stringify({ made, failed, total_files: all.length, new_MB: +(bytes / 1048576).toFixed(2) }));
