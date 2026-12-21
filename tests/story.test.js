// Run with: npm test. Story schema, migration and content data checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MISSIONS } from '../js/missions/index.js';
import { normalizeStory } from '../js/story/progress.js';
import { PROLOGUE } from '../js/story/prologue.js';
import { TOUR_STEPS } from '../js/story/tour.js';
import { FIELD_GUIDE } from '../js/story/fieldGuide.js';
import { PANEL_KEYS, PANEL_CALLOUTS, PANEL_LOCKED_TEXT } from '../js/story/reveal.js';
import { runQuery } from '../js/engine/sql-engine.js';
import { state, resetMission } from '../js/state.js';

test('resetMission leaves story flags alone except the case arrival flag', () => {
  state.missionId = 'first-clue';
  state.story.tourDone = true;
  state.story.panelsRevealed = true;
  state.story.arrivalSeen['first-clue'] = true;
  state.story.arrivalSeen['vanished-violin'] = true;
  resetMission();
  assert.equal(state.story.tourDone, true);
  assert.equal(state.story.panelsRevealed, true);
  assert.equal(state.story.arrivalSeen['first-clue'], undefined);
  assert.equal(state.story.arrivalSeen['vanished-violin'], true);
});

test('every mission has valid arrival, trace and shard story fields', () => {
  assert.ok(MISSIONS.length > 0);
  for (const m of MISSIONS) {
    const where = m.id;
    assert.ok(m.arrival && typeof m.arrival === 'object', `${where}: arrival missing`);
    assert.ok(typeof m.arrival.place === 'string' && m.arrival.place.trim(), `${where}: arrival.place`);
    assert.ok(typeof m.arrival.era === 'string' && m.arrival.era.trim(), `${where}: arrival.era`);
    assert.ok(Array.isArray(m.arrival.lines) && m.arrival.lines.length > 0, `${where}: arrival.lines`);
    assert.ok(m.arrival.lines.every(l => typeof l === 'string' && l.trim()), `${where}: empty arrival line`);

    assert.ok(m.trace && typeof m.trace === 'object', `${where}: trace missing`);
    assert.ok(typeof m.trace.text === 'string' && m.trace.text.trim(), `${where}: trace.text`);
    assert.ok(typeof m.trace.oddity === 'string' && m.trace.oddity.trim(), `${where}: trace.oddity`);
    assert.ok(m.trace.oddity.includes('edited_by: ▒▒▒▒▒▒▒'), `${where}: edit mark missing`);

    assert.ok(m.shard && typeof m.shard === 'object', `${where}: shard missing`);
    assert.ok(['place', 'year', 'alias'].includes(m.shard.kind), `${where}: shard.kind`);
    assert.ok(typeof m.shard.value === 'string' && m.shard.value.trim(), `${where}: shard.value`);
    assert.equal(m.shard.placeholder, true, `${where}: shard placeholder flag`);
  }
});

test('progress migration gives safe defaults and preserves partial story data', () => {
  assert.deepEqual(normalizeStory(undefined, {}), {
    introSeen: false,
    tourDone: false,
    panelsRevealed: false,
    arrivalSeen: {},
    calloutsSeen: {},
  });
  assert.deepEqual(normalizeStory({}, { 'first-clue': [] }), normalizeStory(undefined, {}));

  const returning = normalizeStory(undefined, { 'first-clue': [true, false] });
  assert.equal(returning.introSeen, true);
  assert.equal(returning.tourDone, true);
  assert.equal(returning.panelsRevealed, true);
  assert.equal(returning.calloutsSeen.notebook, true);

  const partial = normalizeStory({ introSeen: true, arrivalSeen: { 'first-clue': true } }, {});
  assert.equal(partial.introSeen, true, 'saved flag kept');
  assert.equal(partial.tourDone, false, 'missing flag defaults for new player');
  assert.equal(partial.panelsRevealed, false);
  assert.equal(partial.arrivalSeen['first-clue'], true, 'partial map kept');
  assert.equal(partial.calloutsSeen.notebook, undefined);

  const partialReturning = normalizeStory({ tourDone: false, arrivalSeen: { x: true } }, { 'first-clue': [true] });
  assert.equal(partialReturning.introSeen, true, 'missing flags default true with progress');
  assert.equal(partialReturning.tourDone, false, 'explicit saved value wins');
  assert.equal(partialReturning.panelsRevealed, true);
  assert.equal(partialReturning.arrivalSeen.x, true);
});

test('prologue data has four complete screens with a table and a query example', () => {
  assert.equal(PROLOGUE.length, 4);
  const ids = new Set();
  for (const screen of PROLOGUE) {
    assert.ok(screen.id && !ids.has(screen.id), 'unique screen id');
    ids.add(screen.id);
    assert.ok(screen.title && screen.title.trim());
    assert.ok(Array.isArray(screen.paragraphs) && screen.paragraphs.length > 0);
    assert.ok(screen.paragraphs.every(p => typeof p === 'string' && p.trim()));
    assert.ok(screen.nextLabel && screen.nextLabel.trim());
  }
  const tables = PROLOGUE.find(s => s.id === 'tables');
  assert.ok(tables.table && tables.table.cols.length && tables.table.rows.length === 3);
  const queries = PROLOGUE.find(s => s.id === 'queries');
  assert.deepEqual(queries.query.parts.map(p => p.label), ['what', 'where']);
  assert.ok(queries.query.parts.every(p => p.text.trim()));
});

test('tour steps are complete, unique and point at real elements', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(TOUR_STEPS.length > 0);
  const ids = new Set();
  for (const step of TOUR_STEPS) {
    assert.ok(step.id && !ids.has(step.id), `duplicate tour id: ${step.id}`);
    ids.add(step.id);
    assert.ok(step.text && step.text.trim(), `${step.id}: text`);
    assert.ok(['next', 'run', 'solved-or-next'].includes(step.advance), `${step.id}: advance`);
    assert.ok(/^#[A-Za-z][\w-]*$/.test(step.selector), `${step.id}: selector`);
    assert.ok(html.includes(`id="${step.selector.slice(1)}"`), `${step.id}: ${step.selector} not in index.html`);
  }
  const consoleStep = TOUR_STEPS.find(s => s.id === 'console');
  assert.equal(consoleStep.advance, 'run');
  assert.equal(consoleStep.prefill, 'SELECT * FROM staff');
});

test('field guide entries are complete and the anatomy example matches real data', () => {
  assert.ok(FIELD_GUIDE.length >= 2);
  const ids = new Set();
  for (const entry of FIELD_GUIDE) {
    assert.ok(entry.id && !ids.has(entry.id), 'unique field guide id');
    ids.add(entry.id);
    assert.ok(entry.title && entry.title.trim());
    assert.ok(Array.isArray(entry.paragraphs) && entry.paragraphs.length > 0 || entry.lines);
  }
  const anatomy = FIELD_GUIDE.find(e => e.id === 'anatomy');
  assert.ok(anatomy);
  assert.ok(anatomy.lines.length > 0 && anatomy.readAs && anatomy.orderNote);
  const example = anatomy.example;
  assert.ok(example);
  const staff = MISSIONS[0].tables.staff;
  assert.deepEqual(example.table, staff, 'uses the real Case 00 staff table');
  const res = runQuery(example.query, MISSIONS[0].tables);
  assert.deepEqual(res.cols, example.result.cols);
  assert.deepEqual(res.rows, example.result.rows, 'worked example result rows are real');
});

test('panel reveal copy is present for each locked panel', () => {
  assert.ok(PANEL_LOCKED_TEXT.includes('first clue'));
  assert.deepEqual(PANEL_KEYS.slice().sort(), ['board', 'notebook', 'skills']);
  for (const key of PANEL_KEYS) {
    assert.ok(PANEL_CALLOUTS[key].title.trim());
    assert.ok(PANEL_CALLOUTS[key].text.trim());
  }
});
