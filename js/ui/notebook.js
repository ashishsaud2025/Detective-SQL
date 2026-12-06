import { $, el } from '../utils/dom.js';
import { mission, isSolved } from '../state.js';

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
}
