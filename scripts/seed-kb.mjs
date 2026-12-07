// Reloads only the mentor's knowledge base (kb_chunks). Needs SUPABASE_URL and SUPABASE_SECRET_KEY.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { chapters } from '../content/index.mjs';
import { buildKb } from './kb.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const kb = buildKb(chapters, ROOT, { allowNoBook: process.env.EB_ALLOW_NO_BOOK === '1' });
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const must = async (p, what) => { const { error } = await p; if (error) throw new Error(what + ': ' + error.message); };
await must(sb.from('kb_chunks').delete().gt('id', 0), 'clear kb');
for (let k = 0; k < kb.length; k += 300) await must(sb.from('kb_chunks').insert(kb.slice(k, k + 300)), 'kb');
console.log(JSON.stringify({ kb: kb.length, book: kb.filter(r => r.src === 'book').length }));
