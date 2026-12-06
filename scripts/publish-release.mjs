// Publishes an APK to the private update channel: uploads it to the public `releases` bucket, re-downloads it to
// verify the SHA-256, then makes it the active row in `app_releases` (installed apps offer it on next start).
// Usage: node scripts/publish-release.mjs dist/EazyBee-2.0.2.apk 5 2.0.2 "What changed" [min_supported]
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY (CI secret; never in the app).
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
const [file, code, name, notes = '', minSupported = '0'] = process.argv.slice(2);
if (!file || !code || !name) { console.error('usage: publish-release.mjs <apk> <version_code> <version_name> [notes] [min_supported]'); process.exit(2); }
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const buf = fs.readFileSync(file), sha = crypto.createHash('sha256').update(buf).digest('hex');
const path = `android/EazyBee-${name}-${sha.slice(0, 8)}.apk`;
const up = await sb.storage.from('releases').upload(path, buf, { contentType: 'application/vnd.android.package-archive', upsert: true });
if (up.error) throw up.error;
const url = sb.storage.from('releases').getPublicUrl(path).data.publicUrl;
const got = Buffer.from(await (await fetch(url)).arrayBuffer());
if (crypto.createHash('sha256').update(got).digest('hex') !== sha) throw new Error('uploaded file does not match (SHA-256)');
const row = { version_code: +code, version_name: name, apk_url: url, sha256: sha, size_bytes: buf.length, notes, min_supported: +minSupported, active: true };
const r = await sb.from('app_releases').upsert(row, { onConflict: 'version_code' }).select().single();
if (r.error) throw r.error;
await sb.from('app_releases').update({ active: false }).lt('version_code', +code);
console.log(JSON.stringify({ version: name, version_code: +code, url, sha256: sha, size_bytes: buf.length }));
