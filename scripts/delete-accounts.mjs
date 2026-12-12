// Deletes the named accounts and nothing else: exact email addresses given on the command line. For test accounts a
// test run could not remove. Needs SUPABASE_URL and SUPABASE_SECRET_KEY. Prints what happened to each address.
import { createClient } from '@supabase/supabase-js';

export const parseEmails = args => {
  const emails = args.flatMap(a => a.split(/[\s,]+/)).map(e => e.trim().toLowerCase()).filter(Boolean);
  if (!emails.length || emails.some(e => !/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e))) throw new Error('give exact email addresses only (no wildcards)');
  return [...new Set(emails)];
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const emails = parseEmails(process.argv.slice(2));
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const ids = new Map();
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) if (emails.includes((u.email || '').toLowerCase())) ids.set(u.email.toLowerCase(), u.id);
    if (data.users.length < 1000) break;
  }
  for (const e of emails) {
    if (!ids.has(e)) { console.log(`${e}: not found`); continue; }
    const { error } = await sb.auth.admin.deleteUser(ids.get(e));
    console.log(`${e}: ${error ? 'FAILED ' + error.message : 'deleted'}`);
    if (error) process.exitCode = 1;
  }
}
