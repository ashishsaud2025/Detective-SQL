import { $, el } from '../utils/dom.js';
import { mission, isSolved, state } from '../state.js';

export function renderNotebook() {
  const box = $('notes');
  box.textContent = '';
  const m = mission();
  const notes = m.stages.filter((_, i) => isSolved(m.id, i));
  if (!notes.length) box.append(el('span', 'No clues yet. Solve a stage to add one.', 'text-mute'));
  notes.forEach(s => box.append(el('p', '🔎 ' + s.note)));
}
