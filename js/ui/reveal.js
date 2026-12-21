// Progressive reveal: lock the board, skill tree and notebook until the first
// clue is solved, then show each panel's one-time callout.
import { el } from '../utils/dom.js';
import { state, markCalloutSeen } from '../state.js';
import { PANEL_KEYS, PANEL_CALLOUTS, PANEL_LOCKED_TEXT } from '../story/reveal.js';

export function renderReveal() {
  const revealed = !!state.story.panelsRevealed;

  document.querySelectorAll('[data-panel]').forEach(panel => {
    const key = panel.dataset.panel;
    if (key === 'notebook') {
      panel.classList.toggle('is-hidden', !revealed);
      return;
    }
    const body = panel.querySelector('[data-panel-body]');
    const lock = panel.querySelector('[data-panel-lock]');
    if (body) body.classList.toggle('is-hidden', !revealed);
    if (lock) {
      lock.classList.toggle('is-hidden', revealed);
      lock.textContent = revealed ? '' : PANEL_LOCKED_TEXT;
    }
  });

  PANEL_KEYS.forEach(key => {
    const box = document.querySelector(`[data-callout="${key}"]`);
    if (!box) return;
    box.textContent = '';
    if (!revealed || state.story.calloutsSeen[key]) return;
    const c = PANEL_CALLOUTS[key];
    const note = el('div', '', 'panel-callout');
    note.setAttribute('role', 'note');
    const p = el('p');
    p.append(el('strong', c.title), el('span', ' ' + c.text));
    const btn = el('button', 'Dismiss', 'btn btn-sm shrink-0');
    btn.type = 'button';
    btn.setAttribute('aria-label', `Dismiss ${key} callout`);
    btn.onclick = () => markCalloutSeen(key);
    note.append(p, btn);
    box.append(note);
  });
}
