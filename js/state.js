// Single source of truth. UI modules call subscribe() and re-render on change.
import { load, save } from './utils/storage.js';
import { MISSIONS, getMission } from './missions/index.js';

const saved = load();
export const state = { missionId: getMission(saved.missionId).id, stage: 0, progress: saved.progress || {} };
const subscribers = new Set();

/** @param {(reason:'stage'|'progress')=>void} fn */
export const subscribe = fn => subscribers.add(fn);
const emit = reason => { save({ missionId: state.missionId, progress: state.progress }); subscribers.forEach(fn => fn(reason)); };

export const mission = () => getMission(state.missionId);
export const solvedList = (id = state.missionId) => state.progress[id] || [];
export const isSolved = (missionId, stage) => !!solvedList(missionId)[stage];

export function firstUnsolved() {
  const n = mission().stages.length;
  for (let i = 0; i < n; i++) if (!isSolved(state.missionId, i)) return i;
  return n - 1;
}
export function setStage(i) { state.stage = i; emit('stage'); }
export function markSolved(i) { const a = [...solvedList()]; a[i] = true; state.progress[state.missionId] = a; emit('progress'); }
export function resetMission() { state.progress[state.missionId] = []; state.stage = 0; emit('stage'); }
export function totals() {
  let solved = 0, all = 0;
  for (const m of MISSIONS) { all += m.stages.length; solved += solvedList(m.id).filter(Boolean).length; }
  return { solved, all };
}
state.stage = firstUnsolved();
