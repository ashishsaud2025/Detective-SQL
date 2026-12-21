import { $, el } from '../utils/dom.js';
import { runQuery } from '../engine/sql-engine.js';
import { checkAnswer } from '../utils/check.js';
import { HINT_COST, HINT_LEVELS } from '../config.js';
import { state, mission, markSolved, setStage, nextMission, isSolved, hintLevel, revealHint, stageXp } from '../state.js';
import { advance } from './case-closed.js';
import { createHistory } from '../utils/history.js';
import { indentEdit, insertEdit } from '../utils/editor.js';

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

// Query history (↑/↓ in the editor), remembered across visits.
const HKEY = 'sqld:history';
const loadHistory = () => { try { const a = JSON.parse(localStorage.getItem(HKEY)); return Array.isArray(a) ? a : []; } catch { return []; } };
const saveHistory = l => { try { localStorage.setItem(HKEY, JSON.stringify(l)); } catch { /* storage unavailable */ } };
const history = createHistory(loadHistory());
let recalled = null;   // text last put in the editor by ↑/↓; while it is unchanged, ↑/↓ keep browsing
let tabEscape = false; // Esc pressed: the next Tab moves focus instead of indenting (keyboard users are not trapped)

/** Apply a pure edit from utils/editor.js, keeping the browser's undo stack when it can. */
function applyEdit(ta, e) {
  ta.focus();
  ta.setSelectionRange(e.from, e.to);
  if (!(document.execCommand && document.execCommand('insertText', false, e.text))) ta.setRangeText(e.text, e.from, e.to, 'end');
  ta.setSelectionRange(e.selStart, e.selEnd);
}

function insertAtCursor(text) {
  const ta = $('q');
  const s = ta.selectionStart ?? ta.value.length, en = ta.selectionEnd ?? s;
  applyEdit(ta, insertEdit(ta.value, s, en, text));
}

function recall(text) {
  const ta = $('q');
  ta.value = recalled = text;
  ta.setSelectionRange(text.length, text.length);
}

function onKeydown(e) {
  if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); submit(); return; }
  if (e.key === 'Escape') { tabEscape = true; return; }
  if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (tabEscape) { tabEscape = false; return; } // let focus leave the editor
    e.preventDefault();
    const ta = e.target;
    applyEdit(ta, indentEdit(ta.value, ta.selectionStart, ta.selectionEnd, e.shiftKey));
    return;
  }
  tabEscape = false;
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const ta = e.target, v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    const browsing = recalled !== null && v === recalled; // unchanged since recalled: arrows always browse, even in multi-line queries
    if (e.key === 'ArrowUp' && !browsing && (s !== en || v.slice(0, s).includes('\n'))) return; // normal caret movement
    if (e.key === 'ArrowDown' && !browsing && (s !== en || v.slice(en).includes('\n'))) return;
    const text = e.key === 'ArrowUp' ? history.prev(v) : history.next();
    if (text === null) return;
    e.preventDefault();
    recall(text);
  }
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
  recalled = null;
  history.reset();
  $('q').value = '';
  $('res').textContent = '';
  $('status').textContent = '';
  setMsg('');
  $('next').classList.add('hidden');
  $('run').disabled = false;
  renderPills();
  updateHintBtn();
}

// Schema panel: always visible next to the editor. Table name = preview it; column = insert it at the caret.
function renderPills() {
  const box = $('pills');
  box.textContent = '';
  Object.entries(mission().tables).forEach(([name, t], i) => {
    const card = el('div', '', 'rounded border border-line bg-lo p-2 flex flex-col gap-1');
    const head = el('button', `${name} · ${t.rows.length} rows`, 'text-left font-mono text-xs font-semibold ' + (i % 2 ? 'text-tert' : 'text-pri'));
    head.title = 'Show every row of ' + name;
    head.onclick = () => previewQuery(`SELECT * FROM ${name};`);
    const cols = el('div', '', 'flex flex-wrap gap-1');
    t.cols.forEach((c, ci) => {
      const sample = t.rows.map(r => r[ci]).find(v => v !== null && v !== undefined);
      const chip = el('button', c, 'font-mono text-xs px-1.5 py-0.5 rounded-sm bg-s1 border border-line');
      chip.title = `Insert “${c}” at the cursor` + (sample !== undefined ? ` (for example ${sample})` : '');
      chip.onclick = () => insertAtCursor(c);
      cols.append(chip);
    });
    card.append(head, cols);
    box.append(card);
  });
}

/** Run a query without checking the current stage (used by the guided tour's first run). */
export function previewRun(sql) {
  history.push(sql); saveHistory(history.list()); recalled = null;
  try {
    renderTable(runQuery(sql, mission().tables));
    setMsg('');
    return true;
  } catch (e) {
    $('res').textContent = '';
    $('status').textContent = '';
    setMsg('⚠ ' + e.message, 'text-err');
    return false;
  }
}

function submit() {
  const m = mission(), stage = m.stages[state.stage];
  const q = $('q').value;
  const ev = new CustomEvent('sqld:run', { detail: { query: q }, cancelable: true });
  if (!document.dispatchEvent(ev)) return; // handled by a listener (guided tour)
  history.push(q); saveHistory(history.list()); recalled = null;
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
  $('q').addEventListener('keydown', onKeydown);
  $('q').addEventListener('blur', () => { tabEscape = false; });
  $('hint').onclick = showHint;
  $('next').onclick = () => (state.stage < mission().stages.length - 1 ? setStage(state.stage + 1) : advance());
}