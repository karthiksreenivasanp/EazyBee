// Applies new SQL files in supabase/migrations (in name order) that are not yet in public.eb_migrations.
// Needs SUPABASE_ACCESS_TOKEN (Management API) and SUPABASE_PROJECT_REF. Use --dry-run to list only.
import fs from 'node:fs';
import path from 'node:path';
const ref = process.env.SUPABASE_PROJECT_REF, tok = process.env.SUPABASE_ACCESS_TOKEN, dry = process.argv.includes('--dry-run');
if (!ref || !tok) { console.error('SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN are required'); process.exit(2); }
async function sql(query) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 400)}`);
  return j;
}
const dir = path.resolve('supabase/migrations');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort();
let done = new Set();
try { done = new Set((await sql('select name from public.eb_migrations')).map(r => r.name)); } catch { console.log('eb_migrations not found: fresh database, applying everything'); }
const todo = files.filter(f => !done.has(f));
console.log(`${files.length} migrations, ${todo.length} to apply${dry ? ' (dry run)' : ''}`);
for (const f of todo) {
  console.log('→', f); if (dry) continue;
  await sql(fs.readFileSync(path.join(dir, f), 'utf8'));
  await sql(`insert into public.eb_migrations (name) values ('${f.replace(/'/g, "''")}') on conflict do nothing`);
}
