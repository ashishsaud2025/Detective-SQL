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
  assert.throws(() => r2('SELECT * FROM swipes RIGHT JOIN people ON swipes.person_id = people.id'), /Only INNER JOIN and LEFT JOIN/);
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

// NULLs, BETWEEN, COUNT(DISTINCT), LEFT JOIN, comments
const nulldb = {
  people: { cols: ['id', 'name', 'alibi'], rows: [[1, 'Ann', 'Gym'], [2, 'Bob', null], [3, 'Cy', 'Gym'], [4, 'Di', null]] },
  visits: { cols: ['id', 'person_id', 'hour'], rows: [[1, 1, 20], [2, 1, 22], [3, 3, 23]] },
};
const rn = q => runQuery(q, nulldb).rows;

test('IS NULL / IS NOT NULL', () => {
  assert.deepEqual(rn('SELECT name FROM people WHERE alibi IS NULL'), [['Bob'], ['Di']]);
  assert.deepEqual(rn('SELECT name FROM people WHERE alibi IS NOT NULL'), [['Ann'], ['Cy']]);
  assert.throws(() => rn('SELECT name FROM people WHERE alibi = NULL'), /IS NULL/);
  assert.throws(() => rn('SELECT name FROM people WHERE alibi IS 5'), /NULL/);
});
test('comparisons with NULL are never true', () => {
  assert.deepEqual(rn("SELECT name FROM people WHERE alibi != 'Gym'"), []);
  assert.deepEqual(rn("SELECT name FROM people WHERE NOT alibi = 'Gym'"), []);
  assert.deepEqual(rn("SELECT name FROM people WHERE alibi = 'Gym' OR alibi IS NULL").length, 4);
  assert.deepEqual(rn("SELECT name FROM people WHERE alibi NOT LIKE 'G%'"), []);
});
test('aggregates skip NULLs, COUNT(*) does not', () => {
  assert.deepEqual(rn('SELECT COUNT(*), COUNT(alibi) FROM people')[0], [4, 2]);
  assert.equal(rn('SELECT MAX(alibi) FROM people')[0][0], 'Gym');
});
test('ORDER BY puts NULLs first ascending, last descending', () => {
  assert.deepEqual(rn('SELECT name FROM people ORDER BY alibi, name').map(r => r[0]), ['Bob', 'Di', 'Ann', 'Cy']);
  assert.deepEqual(rn('SELECT name FROM people ORDER BY alibi DESC, name').map(r => r[0]), ['Ann', 'Cy', 'Bob', 'Di']);
});
test('BETWEEN is inclusive and combines with AND, NOT BETWEEN and NOT IN work', () => {
  assert.deepEqual(rn('SELECT id FROM visits WHERE hour BETWEEN 22 AND 23'), [[2], [3]]);
  assert.deepEqual(rn('SELECT id FROM visits WHERE hour BETWEEN 20 AND 22 AND person_id = 1'), [[1], [2]]);
  assert.deepEqual(rn('SELECT id FROM visits WHERE hour NOT BETWEEN 21 AND 23'), [[1]]);
  assert.deepEqual(rn('SELECT id FROM visits WHERE person_id NOT IN (1)'), [[3]]);
  assert.throws(() => rn('SELECT id FROM visits WHERE hour BETWEEN 20 22'), /Expected AND/);
});
test('COUNT(DISTINCT col)', () => {
  assert.deepEqual(rn('SELECT COUNT(DISTINCT person_id), COUNT(person_id) FROM visits')[0], [2, 3]);
  assert.deepEqual(rn('SELECT COUNT(DISTINCT alibi) FROM people')[0], [1]);
  assert.equal(runQuery('SELECT COUNT(DISTINCT person_id) FROM visits', nulldb).cols[0], 'COUNT(DISTINCT person_id)');
  assert.throws(() => rn('SELECT COUNT(DISTINCT *) FROM visits'), /Name a column/);
});
test('LEFT JOIN keeps unmatched left rows with NULLs', () => {
  assert.equal(rn('SELECT p.name, v.hour FROM people p LEFT JOIN visits v ON v.person_id = p.id').length, 5);
  assert.equal(rn('SELECT p.name FROM people p LEFT OUTER JOIN visits v ON v.person_id = p.id').length, 5);
  assert.deepEqual(rn('SELECT p.name FROM people p LEFT JOIN visits v ON v.person_id = p.id WHERE v.id IS NULL ORDER BY p.name'), [['Bob'], ['Di']]);
  assert.deepEqual(rn('SELECT p.name, COUNT(v.id) FROM people p LEFT JOIN visits v ON v.person_id = p.id GROUP BY p.name ORDER BY p.name'),
    [['Ann', 2], ['Bob', 0], ['Cy', 1], ['Di', 0]]);
  assert.equal(rn('SELECT p.name FROM people p JOIN visits v ON v.person_id = p.id').length, 3); // INNER still drops them
});
test('-- comments are ignored', () => {
  assert.deepEqual(rn('-- who lied?\nSELECT name -- the suspect\nFROM people -- all of them\nWHERE alibi IS NULL -- no alibi\n'), [['Bob'], ['Di']]);
  assert.deepEqual(rn('SELECT name FROM people -- trailing, no newline'), [['Ann'], ['Bob'], ['Cy'], ['Di']]);
  assert.deepEqual(rn("SELECT name FROM people WHERE alibi = 'Gym -- not a comment' OR id = 2"), [['Bob']]);
});

// Case 4: Gilded Scarab
import scarab from '../js/missions/gilded-scarab.js';
const sc = (i, q) => checkAnswer(runQuery(q, scarab.tables), scarab.stages[i].expect, scarab.stages[i]);
test('gilded-scarab accepts intended solutions', () => scarab.stages.forEach((s, i) => assert.equal(sc(i, s.hint), '', 'stage ' + (i + 1))));
test('gilded-scarab rejects shortcuts', () => {
  assert.notEqual(sc(0, 'SELECT name FROM people'), '');
  assert.notEqual(sc(0, "SELECT name FROM people WHERE alibi = ''"), '');
  assert.notEqual(sc(1, "SELECT person_id FROM badge_in WHERE room = 'Display Hall' AND hour > 22"), '');
  assert.notEqual(sc(2, "SELECT COUNT(*) FROM badge_in WHERE room = 'Display Hall'"), '');
  assert.notEqual(sc(2, "SELECT COUNT(person_id) FROM badge_in WHERE room = 'Display Hall'"), '');
  assert.notEqual(sc(3, 'SELECT people.name FROM people JOIN badge_out ON badge_out.person_id = people.id'), '');
  assert.notEqual(sc(3, "SELECT name FROM people WHERE name = 'Greta Holm' OR name = 'Oscar Bell'"), '');
  assert.notEqual(sc(4, "SELECT name FROM people WHERE name = 'Greta Holm'"), '');
  assert.notEqual(sc(4, 'SELECT people.name FROM people LEFT JOIN badge_out ON badge_out.person_id = people.id WHERE badge_out.id IS NULL'), '');
});
test('gilded-scarab hints leave blanks and are not the answer', () => scarab.stages.forEach((s, i) => {
  assert.equal(s.hints.length, 2, 'stage ' + (i + 1));
  assert.ok(s.hints[1].includes('…'));
  assert.ok(!s.hints.includes(s.hint));
}));

// Real SQL: subqueries, expressions and statement guards
test('subqueries run', () => {
  assert.deepEqual(rn('SELECT name FROM people WHERE id IN (SELECT person_id FROM visits WHERE hour > 21)'), [['Ann'], ['Cy']]);
  assert.deepEqual(rn('SELECT name, (SELECT COUNT(*) FROM visits v WHERE v.person_id = people.id) AS n FROM people ORDER BY name'), [['Ann', 2], ['Bob', 0], ['Cy', 1], ['Di', 0]]);
});
test('CASE, functions and arithmetic run', () => {
  assert.deepEqual(rn("SELECT name, CASE WHEN alibi IS NULL THEN 'none' ELSE alibi END FROM people WHERE id = 2"), [['Bob', 'none']]);
  assert.deepEqual(rn('SELECT UPPER(name) FROM people WHERE id = 1'), [['ANN']]);
  assert.deepEqual(rn('SELECT hour * 2 AS doubled FROM visits WHERE id = 1'), [[40]]);
});
test('LIMIT with OFFSET and ORDER BY run together', () => {
  assert.deepEqual(rn('SELECT name FROM people ORDER BY name LIMIT 1 OFFSET 1'), [['Bob']]);
});
test('only single SELECT statements are allowed', () => {
  assert.throws(() => rn('DELETE FROM people'), /Only SELECT/);
  assert.throws(() => rn('SELECT 1; SELECT 2'), /one query at a time/);
});
test('unknown tables get a helpful message', () => assert.throws(() => rn('SELECT * FROM ghosts'), /no table called “ghosts”/));