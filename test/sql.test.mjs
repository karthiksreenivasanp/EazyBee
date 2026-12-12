// Server rules tested on a local PostgreSQL: the app's migrations are applied to a fresh database (with small
// stand-ins for what Supabase provides, test/sql/supabase-stubs.sql) and the SECURITY DEFINER functions are called
// as a signed-in student would call them. Set EB_PG to psql connection options (e.g. "-h /tmp/pg -p 5432 -U postgres");
// without it these tests are skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const PG = process.env.EB_PG ? process.env.EB_PG.split(/\s+/) : null;
const DB = `eb_test_${process.pid}`;
const psql = (sql, db = DB) => execFileSync('psql', [...PG, '-d', db, '-v', 'ON_ERROR_STOP=1', '-qAt', '-c', sql], { encoding: 'utf8' }).trim();
const file = (f, db = DB) => execFileSync('psql', [...PG, '-d', db, '-v', 'ON_ERROR_STOP=1', '-q', '-f', f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const UID = '11111111-1111-4111-8111-111111111111';
function freshDb() {
  psql(`drop database if exists ${DB}`, 'postgres'); psql(`create database ${DB}`, 'postgres');
  file('test/sql/supabase-stubs.sql');
  for (const f of fs.readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) file(path.join('supabase/migrations', f));
  psql(`insert into subjects values ('sci','Science',0); insert into chapters values ('c1','sci',1,1,'Ch','Chapter',null,0);
        insert into lessons values ('c1s1','c1',1,'L',null,null,0); insert into concepts values ('k1','c1s1','K','k',0);
        insert into items (id, lesson_id, chapter_id, concept_id, kind, qtype, payload) values ('i1','c1s1','c1','k1','quiz','mcq','{"a":0}'), ('i2','c1s1','c1','k1','quiz','mcq','{"a":0}');
        insert into auth.users (id, email) values ('${UID}', 'bee@test.local');
        insert into students (id, student_code, display_name) values ('${UID}', 'BEE-AAAA-AAAA', 'Test');`);
}
const setLives = n => psql(`update students set lives = ${n}, lives_at = now() where id = '${UID}'`);
const lives = () => +psql(`select lives from students where id = '${UID}'`);
let k = 0;
const answer = (item, choice, mode = 'quiz') => {
  const id = `00000000-0000-4000-8000-${String(++k).padStart(12, '0')}`;
  const out = psql(`set request.jwt.claim.sub = '${UID}'; select submit_attempts('[{"id":"${id}","item_id":"${item}","mode":"${mode}","response":{"choice":${choice}}}]'::jsonb)`);
  return JSON.parse(out.split('\n').pop()).results[0];
};

const uuid = () => `00000000-0000-4000-8000-${String(++k).padStart(12, '0')}`;
const asStudent = sql => { const out = psql(`set request.jwt.claim.sub = '${UID}'; ${sql}`); return JSON.parse(out.split('\n').pop()); };
const examAnswer = (sid, ref, item, choice) => asStudent(`select submit_attempts('[{"id":"${uuid()}","session_id":"${sid}","session_kind":"exam","session_ref":"${ref}","item_id":"${item}","mode":"exam","response":{"choice":${choice}}}]'::jsonb)`).results[0];
const finishExam = (sid, ref) => asStudent(`select finish_session('${sid}', 'exam', '${ref}', current_date)`);
const sitExam = (ref, n, choice) => { const sid = uuid(); for (let j = 0; j < n; j++) examAnswer(sid, ref, j % 2 ? 'i2' : 'i1', choice); return sid; };
const pots = () => +psql(`select pots from students where id = '${UID}'`);

test('server rules on a local database', { skip: !PG && 'EB_PG not set' }, async t => {
  freshDb();
  t.after(() => psql(`drop database if exists ${DB}`, 'postgres'));

  await t.test('with hearts left, a correct quiz answer earns a Pot', () => {
    setLives(3); const r = answer('i1', 0);
    assert.equal(r.correct, true); assert.equal(r.earned, 1); assert.equal(lives(), 3);
  });
  await t.test('a wrong quiz answer costs a heart, never going below zero', () => {
    setLives(1); assert.equal(answer('i2', 1).lost, 1); assert.equal(lives(), 0);
    assert.equal(answer('i2', 1).lost, 0); assert.equal(lives(), 0);
  });
  await t.test('at zero hearts a quiz answer still counts for progress; only the Pot waits', () => {
    setLives(0); const before = +psql(`select n from concept_mastery where student_id = '${UID}' and concept_id = 'k1'`);
    const r = answer('i1', 0);
    assert.equal(r.error, undefined, 'the answer is accepted'); assert.equal(r.correct, true); assert.equal(r.earned, 0, 'no Pot at zero hearts');
    assert.equal(+psql(`select n from concept_mastery where student_id = '${UID}' and concept_id = 'k1'`), before + 1, 'mastery counts it');
  });
  await t.test('mock exam answers cost no hearts and earn no Pots one by one, but count for mastery', () => {
    setLives(5); const sid = uuid(), before = +psql(`select n from concept_mastery where student_id = '${UID}' and concept_id = 'k1'`);
    const wrong = examAnswer(sid, 'half-kv', 'i1', 1), right = examAnswer(sid, 'half-kv', 'i2', 0);
    assert.equal(wrong.lost, 0); assert.equal(lives(), 5); assert.equal(right.correct, true); assert.equal(right.earned, 0);
    assert.equal(+psql(`select n from concept_mastery where student_id = '${UID}' and concept_id = 'k1'`), before + 2);
  });
  await t.test('a mock exam with fewer than 15 answers is not finished', () => {
    assert.throws(() => finishExam(sitExam('half-kv', 3, 0), 'half-kv'), /exam not finished/);
  });
  await t.test('only the known exams can be finished', () => {
    assert.throws(() => finishExam(sitExam('half-xyz', 15, 0), 'half-xyz'), /unknown exam/);
  });
  await t.test('a finished mock exam keeps the best score and pays 40 Pots once, on a pass', () => {
    const p0 = pots();
    const pass = finishExam(sitExam('half-kv', 15, 0), 'half-kv');
    assert.equal(pass.score, 1); assert.equal(pass.earned, 40); assert.equal(pots(), p0 + 40);
    const fail = finishExam(sitExam('half-kv', 15, 1), 'half-kv');
    assert.equal(fail.score, 0); assert.equal(fail.earned, 0);
    assert.equal(+psql(`select best from exam_checks where student_id = '${UID}' and exam = 'half-kv'`), 1, 'best is kept');
    assert.equal(finishExam(sitExam('half-kv', 15, 0), 'half-kv').earned, 0, 'the pass bonus is paid once');
    assert.equal(finishExam(sitExam('annual-kv', 15, 0), 'annual-kv').earned, 40, 'each exam has its own bonus');
  });
  await t.test('the start-up snapshot lists exam results', () => {
    const snap = asStudent('select my_snapshot()');
    assert.deepEqual(snap.exams.map(e => [e.exam, e.best]).sort(), [['annual-kv', 1], ['half-kv', 1]]);
  });
});
