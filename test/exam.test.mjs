// Mock exams: chapter scopes by school pattern, and the paper builder (sections of 1-, 2-, 3-mark and case questions).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { examPaper, EXAM_BLUEPRINT } from '../public/models.js';
import { exams, EXAM_PATTERNS, chapters, bundle } from '../content/index.mjs';

const items = bundle(1).items;
const byId = new Map(items.map(i => [i.id, i]));
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ch = (...nos) => nos.map(n => `c${n}`);

test('exam scopes follow the researched school patterns', () => {
  const scope = id => exams.find(e => e.id === id)?.chapters;
  assert.deepEqual(scope('half-delhi'), ch(1, 2, 3, 4, 5, 6, 11), 'Delhi 2026-27 mid-term: Ch 1-6 and 11');
  assert.deepEqual(scope('annual-delhi'), ch(2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), 'Delhi annual: Ch 1 is not examined');
  assert.deepEqual(scope('half-kv'), ch(1, 2, 3, 4, 5, 6), 'KV half-yearly: Ch 1-6');
  assert.deepEqual(scope('annual-kv'), chapters.map(c => c.id), 'KV annual: whole book');
  assert.deepEqual(EXAM_PATTERNS.map(p => p.id), ['delhi', 'kv']);
  for (const e of exams) assert.ok(EXAM_PATTERNS.some(p => p.id === e.pattern), e.id);
  assert.deepEqual(bundle(1).exams, exams, 'exams ship in the content bundle');
});

test('the server accepts exactly the exam ids the content defines', () => {
  const sql = fs.readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort().map(f => fs.readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
  const m = [...sql.matchAll(/p_ref in \(([^)]*)\) -- exam ids/g)].pop();
  assert.ok(m, 'finish_session lists the exam ids');
  assert.deepEqual(m[1].match(/'[^']+'/g).map(s => s.slice(1, -1)).sort(), exams.map(e => e.id).sort());
});

for (const e of exams) test(`${e.id}: every section filled, every chapter in scope asked, nothing outside it`, () => {
  const ids = examPaper(items, e.chapters, { rng: rng(7) });
  const qs = ids.map(id => byId.get(id));
  assert.equal(new Set(ids).size, ids.length, 'no question twice');
  assert.ok(qs.every(q => q && e.chapters.includes(q.ch)), 'only chapters in scope');
  assert.deepEqual([...new Set(qs.map(q => q.ch))].sort(), [...e.chapters].sort(), 'every chapter appears');
  assert.equal(ids.length, EXAM_BLUEPRINT.reduce((s, b) => s + b.n, 0));
  // sections in paper order: 1-mark, 2-mark, 3-mark, then case studies
  let k = 0;
  for (const b of EXAM_BLUEPRINT) for (let j = 0; j < b.n; j++, k++) {
    const q = qs[k];
    if (b.qtype === 'case') assert.equal(q.qtype, 'case', `${q.id} in the case section`);
    else { assert.equal(q.marks ?? 1, b.marks, `${q.id} has ${b.marks} mark(s)`); assert.notEqual(q.qtype, 'case'); }
    assert.ok(['quiz', 'boss'].includes(q.kind), `${q.id} is a quiz or chapter-challenge question`);
  }
});

test('the same seed gives the same paper; another seed gives another', () => {
  const e = exams[0];
  assert.deepEqual(examPaper(items, e.chapters, { rng: rng(3) }), examPaper(items, e.chapters, { rng: rng(3) }));
  assert.notDeepEqual(examPaper(items, e.chapters, { rng: rng(3) }), examPaper(items, e.chapters, { rng: rng(4) }));
});

test('a scope smaller than a section still fills what it can, without repeats', () => {
  const ids = examPaper(items, ['c1'], { rng: rng(1) });
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 4 && ids.every(id => byId.get(id).ch === 'c1'));
});
