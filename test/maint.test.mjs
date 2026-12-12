// The one-off maintenance helpers: the account remover takes exact email addresses only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEmails } from '../scripts/delete-accounts.mjs';

test('exact addresses pass through, lower-cased and de-duplicated, comma or space separated', () => {
  assert.deepEqual(parseEmails(['Parent-X@example.com, bee-a@students.eazybee.app', 'parent-x@example.com']),
    ['parent-x@example.com', 'bee-a@students.eazybee.app']);
});

test('wildcards, patterns, bare domains and empty input are refused', () => {
  for (const bad of [[], [''], ['*@example.com'], ['%@students.eazybee.app'], ['bee-*'], ['example.com'], ['a@b']])
    assert.throws(() => parseEmails(bad), /exact email addresses only/);
});
