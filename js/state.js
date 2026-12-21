// Single source of truth. UI modules call subscribe() and re-render on change.
import { load, save } from './utils/storage.js';
import { MISSIONS, getMission } from './missions/index.js';
import { XP_PER_STAGE, HINT_COST, HINT_LEVELS } from './config.js';
import { normalizeStory } from './story/progress.js';

const saved = load();
const savedProgress = saved.progress || {};
export const state = {
  missionId: getMission(saved.missionId).id,
  stage: 0,
  progress: savedProgress,
  hints: saved.hints || {},
  closedId: null, // case finished in this session (not saved)
  story: normalizeStory(saved.story, savedProgress),
  arrivalForced: false, // not saved: "Show arrival again" on the current case
};
const subscribers = new Set();

/** @param {(reason:'stage'|'progress'|'hint'|'story')=>void} fn */
export const subscribe = fn => subscribers.add(fn);
const emit = reason => { save({ missionId: state.missionId, progress: state.progress, hints: state.hints, story: state.story }); subscribers.forEach(fn => fn(reason)); };

export const mission = () => getMission(state.missionId);
export const solvedList = (id = state.missionId) => state.progress[id] || [];
export const isSolved = (missionId, stage) => !!solvedList(missionId)[stage];

export function firstUnsolved() {
  const n = mission().stages.length;
  for (let i = 0; i < n; i++) if (!isSolved(state.missionId, i)) return i;
  return n - 1;
}
export const caseDone = id => getMission(id).stages.every((_, i) => isSolved(id, i));
// A case opens once the one before it is fully solved.
// Locally: set `data-dev-unlock-all` on <html> to play any case out of order.
export const caseUnlocked = id => {
  if (document.documentElement.dataset.devUnlockAll === '1') return true;
  const i = MISSIONS.findIndex(m => m.id === id);
  return i <= 0 || caseDone(MISSIONS[i - 1].id);
};
export const nextMission = () => MISSIONS[MISSIONS.findIndex(m => m.id === state.missionId) + 1] || null;
export function setMission(id) { if (!caseUnlocked(id)) return; state.closedId = null; state.arrivalForced = false; state.missionId = id; state.stage = firstUnsolved(); emit('stage'); }
export function setStage(i) { state.closedId = null; state.stage = i; emit('stage'); }
export function markSolved(i) { const a = [...solvedList()]; a[i] = true; state.progress[state.missionId] = a;
  if (a.some(Boolean)) state.story.panelsRevealed = true; // first solved clue unlocks the other panels
  if (caseDone(state.missionId)) state.closedId = state.missionId; // show the Case Closed card now, not on later page loads
  emit('progress'); }
export function resetMission() { state.progress[state.missionId] = []; state.hints[state.missionId] = []; state.closedId = null; state.stage = 0; state.arrivalForced = false; delete state.story.arrivalSeen[state.missionId]; emit('stage'); }
// ---- story flags (prologue, tour, panel reveal, arrival scenes, callouts)
/** Finish or skip the first-run prologue: land on Case 00, stage 1. */
export function completeIntro() {
  state.story.introSeen = true;
  state.missionId = MISSIONS[0].id;
  state.stage = firstUnsolved();
  state.closedId = null;
  state.arrivalForced = false;
  emit('stage');
}
export function markTourDone() { if (state.story.tourDone) return; state.story.tourDone = true; emit('story'); }
export function dismissArrival(id = state.missionId) { state.story.arrivalSeen[id] = true; state.arrivalForced = false; emit('story'); }
export function forceArrival() { state.arrivalForced = true; emit('story'); }
export function markCalloutSeen(key) {
  if (state.story.calloutsSeen[key]) return;
  state.story.calloutsSeen[key] = true;
  emit('story');
}
// ---- hints: level 0 = none, 1 = nudge, 2 = structure, 3 = full query. Each level used before solving costs HINT_COST XP.
export const hintLevel = (id = state.missionId, stage = state.stage) => ((state.hints[id] || [])[stage]) || 0;
/** Unlock the next hint level for the current clue (free once the clue is solved). Returns the level now unlocked. */
export function revealHint() {
  const id = state.missionId, i = state.stage, cur = hintLevel();
  if (isSolved(id, i) || cur >= HINT_LEVELS) return cur;
  const a = [...(state.hints[id] || [])]; a[i] = cur + 1; state.hints[id] = a;
  emit('hint');
  return cur + 1;
}
export const stageXp = (id, i) => (isSolved(id, i) ? XP_PER_STAGE - HINT_COST * hintLevel(id, i) : 0);
export const caseXp = id => getMission(id).stages.reduce((s, _, i) => s + stageXp(id, i), 0);
export const caseHints = id => getMission(id).stages.reduce((s, _, i) => s + (isSolved(id, i) ? hintLevel(id, i) : 0), 0);

export function totals() {
  let solved = 0, all = 0, xp = 0;
  for (const m of MISSIONS) { all += m.stages.length; solved += solvedList(m.id).filter(Boolean).length; xp += caseXp(m.id); }
  return { solved, all, xp };
}
state.stage = firstUnsolved();
