// Hint XP accounting (state.js runs in Node: storage errors are swallowed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, setStage, revealHint, markSolved, hintLevel, stageXp, caseXp, caseHints, totals, resetMission } from '../js/state.js';
import { XP_PER_STAGE, HINT_COST } from '../js/config.js';

test('each hint level costs XP, capped at 3 levels', () => {
  setStage(0);
  assert.equal(hintLevel(), 0);
  assert.equal(revealHint(), 1);
  assert.equal(revealHint(), 2);
  assert.equal(revealHint(), 3);
  assert.equal(revealHint(), 3, 'no 4th level');
  markSolved(0);
  assert.equal(stageXp(state.missionId, 0), XP_PER_STAGE - 3 * HINT_COST);
});
test('hints after solving are free and do not change XP', () => {
  const xp = stageXp(state.missionId, 0);
  assert.equal(revealHint(), 3);
  assert.equal(stageXp(state.missionId, 0), xp);
});
test('a clue solved with no hints earns full XP; totals add up', () => {
  setStage(1); markSolved(1);
  assert.equal(stageXp(state.missionId, 1), XP_PER_STAGE);
  assert.equal(caseXp(state.missionId), XP_PER_STAGE * 2 - 3 * HINT_COST);
  assert.equal(caseHints(state.missionId), 3);
  assert.equal(totals().xp, caseXp(state.missionId));
});
test('replaying a case clears its hint penalties', () => {
  resetMission();
  assert.equal(hintLevel(state.missionId, 0), 0);
  assert.equal(caseXp(state.missionId), 0);
});