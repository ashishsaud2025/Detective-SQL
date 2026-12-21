import { $, el } from '../utils/dom.js';
import { mission, isSolved, caseDone } from '../state.js';
import { MISSIONS } from '../missions/index.js';

let open = false;

function setOpen(next) {
  open = next;
  $('nbPanel').classList.toggle('hidden', !open);
  $('nbToggle').setAttribute('aria-expanded', String(open));
}

export const openNotebook = () => setOpen(true);
export const closeNotebook = () => setOpen(false);

export function initNotebook() {
  $('nbToggle').onclick = () => setOpen(!open);
  $('nbClose').onclick = () => setOpen(false);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open && $('nb').contains(document.activeElement)) {
      setOpen(false);
    }
  });
}

function renderTrail(box) {
  const trail = el('div', '', 'trail');
  trail.append(el('h3', 'The Trail', 'text-xs font-semibold uppercase tracking-wider text-mute mb-2'));
  const list = el('div', '', 'flex flex-col gap-1');
  MISSIONS.forEach(m => {
    const done = caseDone(m.id);
    const num = String(m.caseNo).padStart(2, '0');
    const slot = el('div', '', 'trail-slot' + (done ? ' filled' : ''));
    slot.title = `Case ${num} · ${m.title}`;
    slot.append(el('span', `Case ${num}`, 'text-xs font-mono text-mute'));
    const value = done && m.shard ? `${m.shard.kind.charAt(0).toUpperCase() + m.shard.kind.slice(1)} · ${m.shard.value}` : '?';
    slot.append(el('span', value, 'font-mono text-xs ' + (done && m.shard ? 'text-pri font-semibold' : 'text-mute')));
    list.append(slot);
  });
  trail.append(list);
  box.append(trail);
}

export function renderNotebook() {
  const box = $('notes');
  box.textContent = '';
  const m = mission();
  const notes = m.stages.filter((_, i) => isSolved(m.id, i));
  const count = $('nbCount');
  count.textContent = String(notes.length);
  count.classList.toggle('hidden', notes.length === 0);
  if (!notes.length) box.append(el('span', 'No clues yet. Solve a stage to add one.', 'text-mute'));
  notes.forEach(s => {
    const p = el('p', '', 'nb-note');
    p.append(el('span', '🔎', 'nb-bullet'), el('span', s.note));
    box.append(p);
  });
  renderTrail(box);
}
