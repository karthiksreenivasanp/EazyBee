// The knowledge-base loader must never drop the textbook passages when the book text is not on this machine
// (CI publishes lesson content without kb/: that is how the live mentor lost the book once).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { reloadKb } from '../scripts/kb.mjs';
import { chapters } from '../content/index.mjs';

function fakeDb() {
  const calls = [];
  const from = t => ({
    delete: () => ({ eq: (c, v) => { calls.push(['delete', c, v]); return Promise.resolve({ error: null }); } }),
    insert: rows => { calls.push(['insert', rows.length, [...new Set(rows.map(r => r.src))].join()]); return Promise.resolve({ error: null }); }
  });
  return { from, calls };
}
const ROOT = path.resolve('.'), EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'nokb-'));

test('without the book text: concept notes are refreshed, book passages are left alone', async () => {
  const db = fakeDb(); const r = await reloadKb(db, chapters, EMPTY);
  assert.equal(r.book, 'kept');
  assert.ok(!db.calls.some(c => c[0] === 'delete' && c[2] === 'book'), JSON.stringify(db.calls));
  assert.ok(db.calls.some(c => c[0] === 'delete' && c[2] === 'concept'));
  assert.ok(db.calls.every(c => c[0] !== 'insert' || c[2] === 'concept'));
});

test('with the book text: book passages are replaced too', { skip: !fs.existsSync(path.join(ROOT, 'kb', 'fecu101.txt')) }, async () => {
  const db = fakeDb(); const r = await reloadKb(db, chapters, ROOT);
  assert.ok(r.book > 500);
  assert.ok(db.calls.some(c => c[0] === 'delete' && c[2] === 'book'));
});

test('a reload that must include the book refuses without it', async () => {
  await assert.rejects(reloadKb(fakeDb(), chapters, EMPTY, { requireBook: true }), /textbook text missing/);
});
