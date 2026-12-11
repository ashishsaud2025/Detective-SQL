import { $, el } from '../utils/dom.js';
import { runQuery } from '../engine/sql-engine.js';
import { checkAnswer } from '../utils/check.js';
import { HINT_COST, HINT_LEVELS } from '../config.js';
import { state, mission, markSolved, setStage, nextMission, isSolved, hintLevel, revealHint, stageXp } from '../state.js';
import { advance } from './case-closed.js';

const setMsg = (text, cls = '') => { $('msg').textContent = text; $('msg').className = 'text-sm min-h-5 ' + cls; };

export function renderTable(r) {
  const t = $('res');
  t.textContent = '';
  const head = el('tr', '', 'bg-s3');
  r.cols.forEach(c => head.append(el('th', c)));
  t.append(head);
  r.rows.forEach(row => {
    const tr = el('tr', '', 'border-t border-line');
    row.forEach(v => tr.append(el('td', v === null ? 'NULL' : String(v))));
    t.append(tr);
  });
  $('status').textContent = r.rows.length + (r.rows.length === 1 ? ' row returned' : ' rows returned');
}

/** Load a query into the editor and run it (used by board, codex and table pills). */
export function previewQuery(sql, { scroll = false } = {}) {
  $('q').value = sql;
  try { renderTable(runQuery(sql, mission().tables)); } catch (e) { /* preview only */ }
  if (scroll) $('q').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

const HINT_NAMES = ['Nudge', 'Structure', 'Full query'];
let hintViewed = false; // true once a hint was shown for the current clue in this view
let viewLevel = 0;      // on a solved clue: which hint level is on screen (stepping through is free)

function updateHintBtn() {
  const solved = isSolved(state.missionId, state.stage), L = hintLevel();
  let label = 'Hint (−' + HINT_COST + ' XP)', title = 'Reveal one hint. Each hint level costs ' + HINT_COST + ' XP.';
  if (solved) { label = viewLevel >= HINT_LEVELS ? 'Show hint (free)' : 'Hint (free)'; title = 'This clue is solved, so hints are free.'; }
  else if (L > 0 && !hintViewed) { label = 'Show last hint'; title = 'Show the hint you already unlocked (free).'; }
  else if (L > 0 && L < HINT_LEVELS) { label = 'Next hint (−' + HINT_COST + ' XP)'; title = 'Unlock the next hint level.'; }
  else if (L >= HINT_LEVELS) { label = 'Show last hint'; title = 'You have unlocked every hint.'; }
  $('hintLbl').textContent = label;
  $('hint').title = title;
}

// Shows ONE hint at a time (never the earlier levels stacked together), so the full query only appears as its own step.
function showHint() {
  const stage = mission().stages[state.stage], solved = isSolved(state.missionId, state.stage);
  let L;
  if (solved) L = viewLevel = Math.min(viewLevel + 1, HINT_LEVELS);
  else if (!hintViewed && hintLevel() > 0) L = hintLevel(); // re-show what is already unlocked, free
  else L = revealHint();                                    // unlock the next level (costs XP), capped at the last one
  hintViewed = true;
  const text = L === HINT_LEVELS ? stage.hint : stage.hints[L - 1];
  const lines = [`Hint ${L} of ${HINT_LEVELS} · ${HINT_NAMES[L - 1]}: ${text}`];
  if (!solved) lines.push(L < HINT_LEVELS ? `Another hint costs ${HINT_COST} XP. So far: −${L * HINT_COST} XP on this clue.` : `Last hint. −${L * HINT_COST} XP on this clue.`);
  setMsg(lines.join('\n'), 'text-mute whitespace-pre-line');
  updateHintBtn();
}

export function resetConsole() {
  hintViewed = false;
  viewLevel = 0;
  $('q').value = '';
  $('res').textContent = '';
  $('status').textContent = '';
  setMsg('');
  $('next').classList.add('hidden');
  $('run').disabled = false;
  renderPills();
  updateHintBtn();
}

function renderPills() {
  const box = $('pills');
  box.textContent = '';
  Object.entries(mission().tables).forEach(([name, t], i) => {
    const b = el('button', `${name} (${t.cols.join(', ')})`, 'font-mono text-xs px-2 py-1 rounded-sm bg-s1 border border-line ' + (i % 2 ? 'text-tert' : 'text-pri'));
    b.onclick = () => previewQuery(`SELECT * FROM ${name};`);
    box.append(b);
  });
}

function submit() {
  const m = mission(), stage = m.stages[state.stage];
  try {
    const result = runQuery($('q').value, m.tables);
    renderTable(result);
    const problem = checkAnswer(result, stage.expect, stage);
    if (problem) return setMsg(problem, 'text-err');
    markSolved(state.stage);
    setMsg(`✔ Clue found! +${stageXp(state.missionId, state.stage)} XP. ${stage.note}`, 'text-ok font-semibold');
    updateHintBtn();
    $('run').disabled = true;
    const last = state.stage === m.stages.length - 1;
    const next = $('next');
    next.textContent = last ? (nextMission() ? 'Next case →' : 'Replay case') : 'Next stage →';
    next.classList.remove('hidden');
    if (last) { const box = $('closed'); box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.focus({ preventScroll: true }); }
  } catch (e) {
    $('res').textContent = '';
    $('status').textContent = '';
    setMsg('⚠ ' + e.message, 'text-err');
  }
}

export function initConsole() {
  $('run').onclick = submit;
  $('q').addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') submit(); });
  $('hint').onclick = showHint;
  $('next').onclick = () => (state.stage < mission().stages.length - 1 ? setStage(state.stage + 1) : advance());
}