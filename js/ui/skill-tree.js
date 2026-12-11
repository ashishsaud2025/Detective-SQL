import { $, el } from '../utils/dom.js';
import { SKILLS } from '../skills/skills.js';
import { TIER_NAMES } from '../config.js';
import { state, isSolved } from '../state.js';
import { previewQuery } from './console.js';

let selected = SKILLS[2];
const mastered = s => !!s.unlock && isSolved(s.unlock.mission, s.unlock.stage);

export function renderSkillTree() {
  const tree = $('tree');
  tree.textContent = '';
  [1, 2, 3, 4].forEach(tier => {
    const group = el('div', '', 'flex flex-col gap-2');
    group.append(el('div', TIER_NAMES[tier], 'text-xs font-semibold uppercase tracking-wider text-pri'));
    const grid = el('div', '', 'grid sm:grid-cols-2 gap-2');
    SKILLS.filter(s => s.tier === tier).forEach(s => {
      const ok = mastered(s), locked = !s.unlock;
      const b = el('button', '', 'text-left p-3 rounded border flex items-center justify-between gap-2 ' + (ok ? 'bg-s2 border-tert' : locked ? 'bg-lo border-line opacity-70' : 'bg-s2 border-line'));
      b.dataset.skill = s.id;
      const text = el('div');
      text.append(el('div', s.code, 'font-mono text-xs ' + (ok ? 'text-tert' : 'text-mute')), el('div', s.label, 'font-semibold'));
      b.append(text, el('span', locked ? 'lock' : ok ? 'check_circle' : 'radio_button_unchecked', 'material-symbols-outlined text-xl ' + (ok ? 'text-tert' : 'text-mute')));
      b.onclick = () => { selected = s; renderCodex(); };
      grid.append(b);
    });
    group.append(grid);
    tree.append(group);
  });
  renderCodex();
}

function renderCodex() {
  const s = selected;
  document.querySelectorAll('[data-skill]').forEach(b => {
    const on = b.dataset.skill === s.id;
    b.style.boxShadow = on ? '0 0 0 2px var(--acc)' : '';
    b.style.borderColor = on ? 'var(--acc)' : '';
  });
  $('cTier').textContent = 'Codex · ' + TIER_NAMES[s.tier].split(' · ')[0];
  $('cStat').textContent = !s.unlock ? 'Coming soon' : mastered(s) ? 'Mastered' : 'Locked';
  $('cTitle').textContent = `${s.code} — ${s.label}`;
  $('cDesc').textContent = s.desc;
  $('cSyn').textContent = s.example;
  const here = !!s.unlock && s.unlock.mission === state.missionId; // examples use that case’s tables
  $('cTry').disabled = !here;
  $('cTry').title = !s.unlock ? '' : here ? '' : 'Switch to that case to try this example';
}

export function initSkillTree() {
  $('cTry').onclick = () => previewQuery(selected.example, { scroll: true });
}
