// Full-screen prologue overlay. Screens come from js/story/prologue.js.
import { el } from '../utils/dom.js';
import { tableElement } from '../utils/table.js';
import { trapTab } from '../utils/focus.js';
import { PROLOGUE } from '../story/prologue.js';

let overlay = null;
let index = 0;
let replay = false;
let onDone = null;
let lastFocus = null;
let dialog = null;

export const prologueOpen = () => !!overlay;

function cleanup() {
  if (!overlay) return;
  document.removeEventListener('keydown', onKey, true);
  overlay.remove();
  overlay = null;
  dialog = null;
  if (lastFocus && lastFocus.isConnected && typeof lastFocus.focus === 'function') {
    lastFocus.focus();
  }
  lastFocus = null;
}

function finish() {
  const cb = onDone;
  onDone = null;
  cleanup();
  if (cb) cb();
}

function onKey(e) {
  if (!overlay) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    finish();
    return;
  }
  trapTab(e, dialog);
}

function renderScreen() {
  const screen = PROLOGUE[index];
  dialog.textContent = '';

  const top = el('div', 'prologue-top');
  const progress = el('span', `${index + 1} of ${PROLOGUE.length}`, 'prologue-progress');
  progress.setAttribute('aria-live', 'polite');
  const skip = el('button', 'Skip intro', 'btn btn-sm');
  skip.type = 'button';
  skip.onclick = finish;
  top.append(progress, skip);

  const heading = el('h2', screen.title, 'font-headline text-2xl sm:text-3xl font-bold');
  heading.id = 'prologue-title';
  dialog.setAttribute('aria-labelledby', 'prologue-title');

  const body = el('div', '', 'prologue-body');
  body.id = 'prologue-body';
  dialog.setAttribute('aria-describedby', 'prologue-body');
  if (screen.kicker) body.append(el('div', screen.kicker, 'font-mono text-xs font-semibold uppercase tracking-wider text-pri'));
  screen.paragraphs.forEach(text => body.append(el('p', text, 'prologue-text')));

  if (screen.table) {
    const wrap = el('div', '', 'prologue-table');
    wrap.append(tableElement(screen.table, { caption: 'staff' }));
    body.append(wrap);
  }
  if (screen.query) {
    const box = el('div', '', 'prologue-query');
    screen.query.parts.forEach(part => {
      const item = el('div', '', 'prologue-query-part');
      item.append(el('code', part.text, 'font-mono text-sm sm:text-base font-semibold text-ink'));
      const label = el('span', '', 'text-xs font-semibold uppercase tracking-wider text-pri');
      label.append(el('span', '↑ ', ''));
      label.append(document.createTextNode(part.label));
      item.append(label);
      box.append(item);
    });
    body.append(box);
  }

  const actions = el('div', '', 'prologue-actions');
  const back = el('button', 'Back', 'btn');
  back.type = 'button';
  back.disabled = index === 0;
  back.classList.toggle('is-hidden', index === 0);
  back.onclick = () => { if (index > 0) { index--; renderScreen(); } };
  const next = el('button', screen.nextLabel || 'Next', 'btn p');
  next.type = 'button';
  next.onclick = () => {
    if (index < PROLOGUE.length - 1) { index++; renderScreen(); }
    else finish();
  };
  actions.append(back, next);

  dialog.append(top, heading, body, actions);
  dialog.focus();
}

export function openPrologue({ replay: isReplay = false, onDone: cb = null } = {}) {
  if (overlay) return;
  replay = isReplay;
  onDone = cb;
  index = 0;
  lastFocus = document.activeElement;

  overlay = el('div', '', 'prologue-backdrop');
  overlay.setAttribute('role', 'presentation');
  dialog = el('div', '', 'prologue-card');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('tabindex', '-1');
  overlay.append(dialog);
  document.body.append(overlay);
  document.addEventListener('keydown', onKey, true);
  renderScreen();
}

/** Replay the prologue without touching any saved progress. */
export const replayPrologue = () => openPrologue({ replay: true });

export function initPrologue() {
  const btn = document.getElementById('replayIntroBtn');
  if (btn) btn.onclick = () => openPrologue({ replay: true });
}
