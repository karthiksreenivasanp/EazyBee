// Reloads only the mentor's knowledge base (kb_chunks), book text required. Needs SUPABASE_URL and SUPABASE_SECRET_KEY.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { chapters } from '../content/index.mjs';
import { reloadKb } from './kb.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
console.log(JSON.stringify(await reloadKb(sb, chapters, ROOT, { requireBook: true })));
