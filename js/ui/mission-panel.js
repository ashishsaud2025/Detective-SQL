import { $, el } from '../utils/dom.js';
import { state, mission, isSolved, firstUnsolved, setStage } from '../state.js';

export function renderMissionPanel() {
  const m = mission(), s = m.stages[state.stage];
  $('emoji').textContent = m.emoji;
  $('title').textContent = m.title;
  $('badge').textContent = `Case ${String(m.caseNo).padStart(2, '0')} · Stage ${state.stage + 1} of ${m.stages.length}`;
  $('concept').textContent = s.concept;
  $('story').textContent = s.story;
  $('task').textContent = s.task;
  $('learn').textContent = '💡 ' + s.learn;

  const dots = $('dots'), reachable = firstUnsolved();
  dots.textContent = '';
  m.stages.forEach((_, i) => {
    const solved = isSolved(m.id, i);
    const b = el('button', '', 'h-2 flex-1 rounded-full ' + (solved ? 'bg-ok' : i === state.stage ? 'bg-acc' : 'bg-line'));
    b.setAttribute('aria-label', 'Stage ' + (i + 1));
    b.disabled = i > reachable;
    b.onclick = () => setStage(i);
    dots.append(b);
  });
}
