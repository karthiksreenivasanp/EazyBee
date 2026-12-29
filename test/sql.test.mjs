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

test('server rules on a local database', { skip: !PG && 'EB_PG not set' }, async t => {
  freshDb();
  t.after(() => psql(`drop database if exists ${DB}`, 'postgres'));

  await t.test('the science registry stores six forms per concept and students cannot write questions',()=>{
    const records=['guide','scene','apply','recall','evidence','reason'].map(f=>
      `('k1.${f}','k1','c1s1','${f}',0,'[]','1','pending','{"q":"Example","o":["x","y"],"a":0,"why":"test","hint":"clue","misconceptions":[null,"y"]}')`);
    psql('insert into science_variants (id,concept_id,lesson_id,form,difficulty,prerequisites,source,review_status,prompt) values '+records.join(','));
    assert.equal(psql("set role authenticated; select count(*) from science_variants"),'6');
    assert.equal(psql("select has_table_privilege('authenticated','public.science_variants','update')"),'f');
    assert.equal(psql("select has_table_privilege('anon','public.science_variants','select')"),'f');
  });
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
});
