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

// Tier III: aggregates, GROUP BY, HAVING, JOIN (case 2 tables)
import heron from '../js/missions/counterfeit-heron.js';
const db2 = heron.tables;
const r2 = q => runQuery(q, db2);

test('aggregates', () => {
  assert.deepEqual(r2('SELECT COUNT(*), MAX(hour), MIN(hour), SUM(hour) FROM swipes').rows, [[10, 23, 20, 215]]);
  assert.equal(r2('SELECT AVG(hour) FROM swipes').rows[0][0], 21.5);
  assert.equal(r2("SELECT COUNT(*) FROM swipes WHERE room = 'Nowhere'").rows[0][0], 0);
});
test('GROUP BY, HAVING and ORDER BY aggregate', () => {
  assert.equal(r2('SELECT room, COUNT(*) FROM swipes GROUP BY room').rows.length, 5);
  assert.deepEqual(r2('SELECT person_id FROM swipes GROUP BY person_id HAVING COUNT(*) > 3').rows, [[3]]);
  assert.deepEqual(r2('SELECT room, COUNT(*) AS n FROM swipes GROUP BY room ORDER BY n DESC, room LIMIT 2').rows, [['Lobby', 3], ['Gallery East', 2]]);
});
test('JOIN with and without aliases', () => {
  const a = r2("SELECT people.name FROM swipes JOIN people ON swipes.person_id = people.id WHERE swipes.room = 'Restoration Lab'").rows;
  const b = r2("SELECT p.name FROM swipes s INNER JOIN people p ON s.person_id = p.id WHERE s.room = 'Restoration Lab'").rows;
  assert.deepEqual(a.map(r => r[0]).sort(), ['Lena Okafor', 'Tom Brandt']);
  assert.deepEqual(a, b);
  assert.equal(r2('SELECT * FROM swipes JOIN people ON swipes.person_id = people.id').rows.length, 10);
});
test('helpful Tier III errors', () => {
  assert.throws(() => r2('SELECT id FROM swipes JOIN people ON swipes.person_id = people.id'), /more than one table/);
  assert.throws(() => r2('SELECT room FROM swipes WHERE COUNT(*) > 1'), /HAVING/);
  assert.throws(() => r2('SELECT room, hour FROM swipes GROUP BY room'), /must appear in GROUP BY/);
  assert.throws(() => r2('SELECT * FROM swipes LEFT JOIN people ON swipes.person_id = people.id'), /Only INNER JOIN/);
});
test('hard-coding is rejected in case 2', () => {
  const c = (i, q) => checkAnswer(r2(q), heron.stages[i].expect, heron.stages[i]);
  assert.notEqual(c(3, "SELECT name FROM people WHERE name = 'Tom Brandt'"), '');
  assert.notEqual(c(4, "SELECT p.name FROM people p WHERE p.id = 3"), '');
  assert.notEqual(c(0, 'SELECT id FROM swipes'), '');
});

test('every stage has a nudge and a structure hint that are not the answer', () => {
  for (const m of [vv, heron]) m.stages.forEach((s, i) => {
    assert.equal(s.hints.length, 2, `${m.id} stage ${i + 1}`);
    assert.ok(s.hints[1].includes('…'), 'structure hint should leave blanks: ' + s.hints[1]);
    assert.ok(!s.hints.includes(s.hint));
  });
});