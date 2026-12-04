// Run with: npm test. Engine + answer-checker regression tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runQuery } from '../js/engine/sql-engine.js';
import { checkAnswer } from '../js/utils/check.js';
import vv from '../js/missions/vanished-violin.js';

const db = vv.tables;
const rows = q => runQuery(q, db).rows;

test('whitespace and semicolons are tolerated', () => {
  for (const q of ['SELECT * FROM suspects ', 'SELECT * FROM suspects\n', 'SELECT * FROM suspects;  ', '  select * from SUSPECTS  '])
    assert.equal(rows(q).length, 4, JSON.stringify(q));
});
test('quote errors are clear', () => {
  assert.throws(() => runQuery("SELECT name FROM keycard_log WHERE room = 'Concert Vault", db), /Missing closing quote/);
  assert.throws(() => runQuery('SELECT name FROM keycard_log WHERE room = @', db), /near “@”/);
});
test('double-quoted text works', () => assert.equal(rows('SELECT name FROM keycard_log WHERE room = "Concert Vault"').length, 2));
test('text equality is case-insensitive', () => {
  assert.equal(rows("SELECT name FROM keycard_log WHERE room = 'concert vault'").length, 2);
  assert.equal(rows("SELECT name FROM keycard_log WHERE room IN ('ARCHIVE')").length, 1);
});
test('DISTINCT runs before LIMIT', () => {
  assert.equal(rows('SELECT DISTINCT name FROM keycard_log LIMIT 3').length, 3);
  assert.equal(new Set(rows('SELECT DISTINCT name FROM keycard_log').map(r => r[0])).size, 4);
});
test('COUNT(*) counts all matching rows', () => assert.equal(rows("SELECT COUNT(*) FROM keycard_log WHERE room = 'Concert Vault'")[0][0], 2));
test('ORDER BY may use a column that is not selected', () => assert.deepEqual(rows('SELECT name FROM keycard_log ORDER BY hour DESC LIMIT 1'), [['Clara Vance']]));

const check = (i, q) => checkAnswer(runQuery(q, db), vv.stages[i].expect, vv.stages[i]);
test('stages reject hardcoded or shortcut answers', () => {
  assert.notEqual(check(0, 'SELECT name FROM suspects'), '');
  assert.notEqual(check(2, "SELECT name FROM suspects WHERE name = 'Clara Vance'"), '');
  assert.notEqual(check(3, "SELECT name FROM keycard_log WHERE room = 'Concert Vault' AND hour = 23"), '');
  assert.notEqual(check(4, "SELECT name FROM keycard_log WHERE room = 'Concert Vault' AND hour >= 22"), '');
});
test('stages accept intended solutions', () => vv.stages.forEach((s, i) => assert.equal(check(i, s.hint), '', 'stage ' + (i + 1))));