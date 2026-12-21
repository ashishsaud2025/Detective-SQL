import { $, el } from '../utils/dom.js';
import { SKILLS } from '../skills/skills.js';
import { state, mission, caseDone, caseXp, caseHints, nextMission, setMission, resetMission } from '../state.js';

/** Move on from a finished case: open the next one, or replay the last one (after a confirm). */
export function advance() {
  const nm = nextMission();
  if (nm) return setMission(nm.id);
  if (window.confirm('Replay this case? Your progress on it will be reset.')) resetMission();
}

/** Shows a "Case Closed" card right after the last stage of the current case is solved (not when reloading a finished case). */
export function renderCaseClosed() {
  const box = $('closed'), m = mission();
  const show = state.closedId === m.id && caseDone(m.id) && state.stage === m.stages.length - 1;
  box.classList.toggle('hidden', !show);
  box.textContent = '';
  if (!show) return;

  const c = m.closing || {}, nm = nextMission();
  const skills = SKILLS.filter(s => s.unlock && s.unlock.mission === m.id);
  const num = String(m.caseNo).padStart(2, '0');

  const top = el('div', '', 'flex flex-wrap items-center gap-3');
  top.append(el('span', 'task_alt', 'material-symbols-outlined text-ok text-3xl'), el('h2', 'Case Closed', 'font-headline text-2xl font-bold'),
    el('span', `Case ${num} · ${m.title}`, 'px-3 py-1 rounded-full bg-s3 text-xs font-semibold'));

  const body = el('div', '', 'flex flex-col gap-2');
  if (c.culprit) body.append(el('div', 'Culprit: ' + c.culprit, 'font-semibold'));
  if (c.verdict) body.append(el('p', c.verdict, 'text-mute max-w-prose'));
  if (m.trace) {
    const note = el('div', '', 'trace-note');
    note.append(el('div', 'Records note', 'trace-label'), el('p', m.trace.text, 'trace-text'), el('p', m.trace.oddity, 'trace-oddity'));
    body.append(note);
  }
  if (m.shard) {
    const kind = m.shard.kind.charAt(0).toUpperCase() + m.shard.kind.slice(1);
    const row = el('div', '', 'flex');
    row.append(el('span', `Shard recovered: ${kind} · ${m.shard.value}`, 'shard-chip'));
    body.append(row);
  }

  const stats = el('div', '', 'flex flex-wrap gap-2 text-xs font-mono');
  const hints = caseHints(m.id);
  [`${m.stages.length} of ${m.stages.length} clues`, `+${caseXp(m.id)} XP`, hints ? `${hints} hint${hints > 1 ? 's' : ''} used` : 'No hints used'].forEach(t => stats.append(el('span', t, 'px-3 py-1 rounded-full bg-lo border border-line')));
  skills.forEach(s => stats.append(el('span', '★ ' + s.label, 'px-3 py-1 rounded-full bg-lo border border-line text-pri')));

  const foot = el('div', '', 'flex flex-wrap items-center gap-3');
  const go = el('button', nm ? `Open Case ${String(nm.caseNo).padStart(2, '0')} · ${nm.title} →` : 'Replay case', 'btn p');
  go.onclick = advance;
  foot.append(go);
  if (!nm) foot.append(el('span', 'You have solved every case available. More are on the way.', 'text-sm text-mute'));

  box.append(top, body, stats, foot);
}