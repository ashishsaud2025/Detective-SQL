import { $, el } from '../utils/dom.js';
import { MISSIONS } from '../missions/index.js';
import { state, setMission, caseUnlocked } from '../state.js';

export function renderCasePicker() {
  const box = $('cases');
  box.textContent = '';
  MISSIONS.forEach(m => {
    const open = caseUnlocked(m.id), on = m.id === state.missionId;
    const b = el('button', '', 'btn' + (on ? ' p' : ''));
    b.append(open ? el('span', m.emoji) : el('span', 'lock', 'material-symbols-outlined'), el('span', `Case ${String(m.caseNo).padStart(2, '0')} · ${m.title}`));
    b.disabled = !open;
    b.title = open ? '' : 'Solve the previous case to unlock';
    b.setAttribute('aria-current', on ? 'true' : 'false');
    b.onclick = () => setMission(m.id);
    box.append(b);
  });
}