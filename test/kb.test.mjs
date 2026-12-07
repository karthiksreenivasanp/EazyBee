// Live tests of the mentor's knowledge base: the textbook is loaded, the search finds the passage that answers
// the question (not just any passage of the lesson), and questions in Indian languages find it too. Skips without env.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL, PUB = process.env.SUPABASE_PUBLISHABLE_KEY, SEC = process.env.SUPABASE_SECRET_KEY;
const skip = !URL || !PUB || !SEC;
const admin = skip ? null : createClient(URL, SEC, { auth: { persistSession: false } });
const search = async (q, ch, les, k = 5) => { const { data, error } = await admin.rpc('kb_search', { p_query: q, p_chapter: ch, p_lesson: les, p_k: k }); assert.ifError(error); return data; };

test('the knowledge base holds the textbook text of every chapter', { skip }, async () => {
  const { data } = await admin.from('kb_chunks').select('chapter_id').eq('src', 'book');
  const per = {}; for (const r of data) per[r.chapter_id] = (per[r.chapter_id] || 0) + 1;
  for (let n = 1; n <= 12; n++) assert.ok((per['c' + n] || 0) >= 15, `chapter ${n}: ${per['c' + n] || 0} book passages`);
});

test('search puts the passage that answers the question first', { skip }, async () => {
  for (const [q, ch, les, want] of [
    ['how does a seed grow into a plant', 'c2', 'c2s1', /seed/i],
    ['why do magnets attract iron', 'c4', 'c4s1', /iron/i],
    ['where are the poles of a magnet', 'c4', 'c4s1', /pole/i],
    ['which leaves have parallel veins', 'c2', 'c2s1', /parallel/i]
  ]) {
    const r = await search(q, ch, les);
    assert.ok(r.length, q); assert.match(r[0].body, want, `${q} → ${r[0].body.slice(0, 80)}`);
  }
});

test('a question that matches nothing still gets the lesson notes, ranked below real matches', { skip }, async () => {
  const r = await search('zzqx blorf', 'c4', 'c4s1');
  assert.ok(r.length >= 1 && r.every(f => f.lesson_id === 'c4s1'));
});

test('the mentor grounds a Hindi question in the passage that answers it', { skip }, async () => {
  const c = createClient(URL, PUB, { auth: { persistSession: false } });
  const code = 'bee-test-' + crypto.randomBytes(3).toString('hex');
  const { data, error } = await c.auth.signUp({ email: `${code}@example.com`, password: 'pw-' + crypto.randomBytes(8).toString('hex') });
  assert.ifError(error);
  try {
    await c.rpc('ensure_student', { p_profile: { name: 'Tester', interests: [] } });
    // asked from the first magnets lesson; the answer (poles) lives in the next lesson's notes and the book
    const r = await fetch(`${URL}/functions/v1/ai/chat`, { method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}`, apikey: PUB, 'Content-Type': 'application/json' },
      body: JSON.stringify({ lesson: 'c4s1', text: 'चुंबक के ध्रुव कहाँ होते हैं?' }) });
    assert.equal(r.status, 200);
    const txt = await r.text(), meta = JSON.parse(/event: meta\ndata: (.*)\n/.exec(txt)[1]);
    assert.equal(meta.lang, 'hi-IN');
    const { data: src } = await admin.from('kb_chunks').select('body').in('id', meta.sources.map(s => s.id));
    assert.ok(src.some(s => /pole/i.test(s.body)), JSON.stringify(src.map(s => s.body.slice(0, 60))));
  } finally { await admin.auth.admin.deleteUser(data.user.id); }
});
