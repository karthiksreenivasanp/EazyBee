// Live security + logic tests against the Supabase project (real accounts, real RLS). Creates and deletes test users.
// Needs SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY. Skips when they are not set.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL, PUB = process.env.SUPABASE_PUBLISHABLE_KEY, SEC = process.env.SUPABASE_SECRET_KEY;
const skip = !URL || !PUB || !SEC;
const admin = skip ? null : createClient(URL, SEC, { auth: { persistSession: false } });
const made = [];
const code8 = () => { const a = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; let s = ''; for (const b of crypto.randomBytes(8)) s += a[b % 32]; return `BEE-${s.slice(0, 4)}-${s.slice(4)}`; };
async function user(email, password = 'test-' + crypto.randomBytes(6).toString('hex')) {
  const c = createClient(URL, PUB, { auth: { persistSession: false } });
  const { data, error } = await c.auth.signUp({ email, password });
  if (error) throw error;
  made.push(data.user.id);
  return c;
}
const uuid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

test('cloud: accounts, RLS, server grading, Pots, lives, store, guardian link', { skip }, async t => {
  const codeA = code8(), codeB = code8();
  const A = await user(codeA.toLowerCase() + '@students.eazybee.app');
  const B = await user(codeB.toLowerCase() + '@students.eazybee.app');
  const G = await user(`guardian-${crypto.randomBytes(4).toString('hex')}@example.com`);
  const sa = (await A.rpc('ensure_student', { p_profile: { name: 'Asha', grade: 6, bee: 'zip', interests: ['cricket'] } })).data;
  const sbb = (await B.rpc('ensure_student', { p_profile: { name: 'Bala' } })).data;
  assert.equal(sa.student_code, codeA, 'student ID comes from the account and is permanent');
  assert.match(sbb.student_code, /^BEE-/);
  assert.equal((await A.rpc('ensure_student', { p_profile: { name: 'Other' } })).data.student_code, codeA, 'ensure_student is idempotent');

  await t.test('a student sees only their own row', async () => {
    const { data } = await A.from('students').select('id');
    assert.deepEqual(data.map(r => r.id), [sa.id]);
  });
  await t.test('a student cannot change Pots or lives directly', async () => {
    const r1 = await A.from('students').update({ pots: 9999 }).eq('id', sa.id);
    assert.ok(r1.error, 'update pots must fail');
    const r2 = await A.from('pots_ledger').insert({ student_id: sa.id, delta: 100, reason: 'x', ref: 'y', balance_after: 100 });
    assert.ok(r2.error, 'insert ledger must fail');
    const r3 = await A.rpc('eb_pots', { p_student: sa.id, p_delta: 500, p_reason: 'hack', p_ref: '1' });
    assert.ok(r3.error, 'internal helper must not be callable');
    const r4 = await A.from('students').update({ display_name: 'Asha K' }).eq('id', sa.id).select('display_name');
    assert.equal(r4.data?.[0]?.display_name, 'Asha K', 'profile fields are editable');
  });

  const sess = uuid();
  await t.test('answers are graded on the server (a wrong answer cannot be claimed right)', async () => {
    const { data, error } = await A.rpc('submit_attempts', { p_attempts: [
      { id: uuid(), session_id: sess, session_kind: 'lesson_quiz', session_ref: 'c4s1', item_id: 'c4s1.q0', mode: 'quiz', response: { choice: 0 }, ms: 4000, client_at: now() },
      { id: uuid(), session_id: sess, item_id: 'c4s1.q1', mode: 'quiz', response: { value: 'lodestones' }, ms: 4000, client_at: now() },
      { id: uuid(), session_id: sess, item_id: 'c4s1.q2', mode: 'quiz', response: { value: true }, ms: 4000, client_at: now(), claimed_correct: true },
      { id: uuid(), session_id: sess, item_id: 'c4s1.q3', mode: 'quiz', response: { pairs: { 'Iron pin': 'Magnetic', 'Wooden scale': 'Non-magnetic', 'Steel clip': 'Magnetic' } }, ms: 4000, client_at: now() }] });
    assert.ifError(error);
    assert.deepEqual(data.results.map(r => r.correct), [true, true, false, true]);
    assert.equal(data.state.pots, 3, '1 Pot per correct checked answer');
    assert.equal(data.state.lives, 4, 'one wrong quiz answer costs one life');
    const m = await A.from('concept_mastery').select('concept_id,p_known,n');
    assert.ok(m.data.length >= 1 && m.data.every(r => r.p_known > 0 && r.p_known < 1), 'BKT mastery stored');
  });
  await t.test('duplicate submissions and replays pay nothing', async () => {
    const id = uuid();
    const one = await A.rpc('submit_attempts', { p_attempts: [{ id, item_id: 'c4s2.q1', mode: 'practice', response: { choice: 0 }, client_at: now() }] });
    const two = await A.rpc('submit_attempts', { p_attempts: [{ id, item_id: 'c4s2.q1', mode: 'practice', response: { choice: 0 }, client_at: now() }] });
    assert.equal(one.data.results[0].earned, 1); assert.equal(two.data.results[0].dup, true);
    const three = await A.rpc('submit_attempts', { p_attempts: [{ id: uuid(), item_id: 'c4s2.q1', mode: 'practice', response: { choice: 0 }, client_at: now() }] });
    assert.equal(three.data.results[0].earned, 0, 'same item pays once a day');
  });
  await t.test('finishing a session recomputes the score and pays once', async () => {
    const f1 = await A.rpc('finish_session', { p_id: sess, p_kind: 'lesson_quiz', p_ref: 'c4s1', p_local_day: today(), p_extra: {} });
    assert.ifError(f1.error);
    assert.equal(f1.data.score, 0.75); assert.equal(f1.data.earned, 10 + 5 + 5, '10 for passing + 5 per new star');
    assert.equal(f1.data.state.streak, 1);
    assert.ok(f1.data.achievements.some(a => a.id === 'first_lesson'));
    const f2 = await A.rpc('finish_session', { p_id: sess, p_kind: 'lesson_quiz', p_ref: 'c4s1', p_local_day: today(), p_extra: {} });
    assert.equal(f2.data.dup, true);
    const stolen = await B.rpc('finish_session', { p_id: sess, p_kind: 'lesson_quiz', p_ref: 'c4s1', p_local_day: today(), p_extra: {} });
    assert.ok(stolen.error, 'another student cannot finish this session');
  });
  await t.test('store: cannot overspend; purchases are idempotent; lives refill', async () => {
    const poor = await B.rpc('buy_item', { p_item: 'hat_crown', p_idem: uuid() });
    assert.match(poor.error?.message || '', /not enough pots/);
    const idem = uuid();
    const b1 = await A.rpc('buy_item', { p_item: 'life_1', p_idem: idem });
    assert.ifError(b1.error); assert.equal(b1.data.state.lives, 5);
    const b2 = await A.rpc('buy_item', { p_item: 'life_1', p_idem: idem });
    assert.equal(b2.data.dup, true);
    const bal = (await A.rpc('get_state')).data.pots;
    const hat = await A.rpc('buy_item', { p_item: 'neck_bow', p_idem: uuid() });
    assert.ifError(hat.error); assert.equal(hat.data.state.pots, bal - 15);
    const eq = await A.rpc('equip_item', { p_slot: 'neck', p_item: 'neck_bow' });
    assert.equal(eq.data.equipped.neck, 'neck_bow');
    const notMine = await A.rpc('equip_item', { p_slot: 'head', p_item: 'hat_crown' });
    assert.ok(notMine.error, 'cannot equip unowned item');
  });
  await t.test('Dino game pays at most 5 per run and needs real play time', async () => {
    const g = await A.rpc('game_reward', { p_run: uuid(), p_collected: 50, p_ms: 4000 });
    assert.equal(g.data.earned, 2, 'capped by play time (2 s per Pot)');
    const run = uuid();
    const g2 = await A.rpc('game_reward', { p_run: run, p_collected: 50, p_ms: 60000 });
    assert.equal(g2.data.earned, 5);
    const g3 = await A.rpc('game_reward', { p_run: run, p_collected: 50, p_ms: 60000 });
    assert.equal(g3.data.earned, 0, 'same run pays once');
  });
  await t.test('grown-up: no access before linking, wrong code refused, access after linking, never to other children', async () => {
    await G.rpc('ensure_guardian', { p_name: 'Parent' });
    const before = await G.from('lesson_progress').select('*').eq('student_id', sa.id);
    assert.equal(before.data.length, 0);
    const rep0 = await G.rpc('child_report', { p_student: sa.id });
    assert.ok(rep0.error);
    const { data: lc } = await A.rpc('create_link_code');
    assert.match(lc.code, /^\d{6}$/);
    const wrong = await G.rpc('link_child', { p_student_code: codeA, p_code: lc.code === '000000' ? '111111' : '000000' });
    assert.ok(wrong.error);
    const ok = await G.rpc('link_child', { p_student_code: codeA, p_code: lc.code });
    assert.ifError(ok.error); assert.equal(ok.data.name, 'Asha K');
    const reuse = await G.rpc('link_child', { p_student_code: codeA, p_code: lc.code });
    assert.ok(reuse.error, 'a link code works once');
    const after = await G.from('lesson_progress').select('lesson_id,stars').eq('student_id', sa.id);
    assert.equal(after.data[0].stars, 2);
    const rep = await G.rpc('child_report', { p_student: sa.id });
    assert.ifError(rep.error); assert.ok(rep.data.mastery.length >= 1); assert.ok(rep.data.calibration.n >= 4);
    const other = await G.rpc('child_report', { p_student: sbb.id });
    assert.ok(other.error, 'cannot read a child that is not linked');
    const otherRows = await G.from('attempts').select('id').eq('student_id', sbb.id);
    assert.equal(otherRows.data.length, 0);
    const studentCannotBeGuardian = await A.rpc('ensure_guardian', { p_name: 'x' });
    assert.ok(studentCannotBeGuardian.error);
    const cannotWrite = await G.from('students').update({ display_name: 'hacked' }).eq('id', sa.id).select();
    assert.equal(cannotWrite.data?.length || 0, 0, 'grown-ups can read, not edit, a child');
  });
  await t.test('at 0 lives answers still count (no Pots, no block); practice earns a life back', async () => {
    const quiz = n => Array.from({ length: n }, (_, k) => ({ id: uuid(), item_id: `c1s1.q${k % 3}`, mode: 'quiz', response: { choice: 99 }, client_at: now() }));
    let st = (await B.rpc('submit_attempts', { p_attempts: quiz(5) })).data.state;
    assert.equal(st.lives, 0);
    const r = await B.rpc('submit_attempts', { p_attempts: quiz(1) });
    assert.ifError(r.error);
    assert.equal(r.data.results[0].error, undefined, 'the answer is accepted at 0 lives');
    assert.equal(r.data.results[0].earned ?? 0, 0, 'no Pots at 0 lives');
    assert.equal(r.data.state.lives, 0, 'lives never go below 0');
    const ps = uuid(), items = ['c1s1.q0', 'c1s1.q1', 'c1s1.q2'];
    await B.rpc('submit_attempts', { p_attempts: items.map(i => ({ id: uuid(), session_id: ps, session_kind: 'practice', item_id: i, mode: 'practice', response: { choice: 0 }, client_at: now() })) });
    const f = await B.rpc('finish_session', { p_id: ps, p_kind: 'practice', p_ref: null, p_local_day: today(), p_extra: {} });
    assert.ifError(f.error); assert.equal(f.data.state.lives, 1, 'practice refills one life');
  });
  await t.test('review schedule: own rows only', async () => {
    const row = { item_id: 'c1s1.k0', stability: 3.17, difficulty: 5.3, due: now(), last_review: now(), reps: 1, lapses: 0 };
    const own = await A.from('item_memory').upsert({ student_id: sa.id, ...row }).select();
    assert.ifError(own.error); assert.equal(own.data.length, 1);
    const again = await A.from('item_memory').upsert({ student_id: sa.id, ...row, reps: 2 }).select('reps');
    assert.equal(again.data[0].reps, 2, 'upsert updates');
    const other = await A.from('item_memory').upsert({ student_id: sbb.id, ...row });
    assert.ok(other.error, 'cannot write another student');
  });
  await t.test('signed-out users cannot read anyone', async () => {
    const anon = createClient(URL, PUB, { auth: { persistSession: false } });
    const r = await anon.from('students').select('id');
    assert.ok(r.error || r.data.length === 0);
    const kb = await anon.from('kb_chunks').select('id').limit(1);
    assert.ok(kb.error, 'knowledge base text is server-only');
    const items = await anon.from('items').select('id').limit(1);
    assert.equal(items.data.length, 1, 'content is public');
  });
});

test.after(async () => { if (admin) for (const id of made) await admin.auth.admin.deleteUser(id); });
