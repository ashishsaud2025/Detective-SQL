// Field Guide dialog: entry content comes from js/story/fieldGuide.js.
import { el } from '../utils/dom.js';
import { tableElement } from '../utils/table.js';
import { trapTab } from '../utils/focus.js';
import { FIELD_GUIDE, REPLAY_INTRO_LABEL } from '../story/fieldGuide.js';
import { replayPrologue } from './prologue.js';

let overlay = null;
let dialog = null;
let lastFocus = null;

export const fieldGuideOpen = () => !!overlay;

function onKey(e) {
  if (!overlay) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeFieldGuide();
    return;
  }
  trapTab(e, dialog);
}

function closeFieldGuide() {
  if (!overlay) return;
  document.removeEventListener('keydown', onKey, true);
  overlay.remove();
  overlay = null;
  dialog = null;
  if (lastFocus && lastFocus.isConnected && typeof lastFocus.focus === 'function') lastFocus.focus();
  lastFocus = null;
}

function tableBlock(table, caption) {
  const wrap = el('div', '', 'prologue-table');
  wrap.append(tableElement(table, { caption }));
  return wrap;
}

function renderEntry(entry) {
  const section = el('section', '', 'flex flex-col gap-2');
  section.append(el('h3', entry.title, 'font-headline text-xl font-bold'));

  (entry.paragraphs || []).forEach(text => section.append(el('p', text, 'text-sm text-mute max-w-prose')));

  if (entry.lines) {
    const box = el('div', '', 'fg-code');
    entry.lines.forEach(line => {
      const row = el('div', '', 'fg-code-line');
      row.append(el('code', line.code, 'fg-code-text'), el('span', line.note, 'fg-code-note'));
      box.append(row);
    });
    section.append(box);
  }
  if (entry.readAs) section.append(el('p', entry.readAs, 'text-sm text-ink'));

  if (entry.example) {
    const ex = entry.example;
    const box = el('div', '', 'flex flex-col gap-3 mt-1');
    box.append(el('h4', ex.heading, 'text-xs font-semibold uppercase tracking-wider text-pri'));
    box.append(tableBlock(ex.table, 'staff'));
    box.append(el('pre', ex.query, 'fg-query'));
    box.append(el('div', 'Running the query above returns:', 'text-xs text-mute'));
    box.append(tableBlock(ex.result, 'result'));
    box.append(el('p', ex.note, 'text-sm text-mute max-w-prose'));
    section.append(box);
  }
  if (entry.orderNote) section.append(el('p', entry.orderNote, 'text-sm text-mute max-w-prose'));
  return section;
}

export function openFieldGuide() {
  if (overlay) return;
  lastFocus = document.activeElement;
  overlay = el('div', '', 'prologue-backdrop');
  overlay.setAttribute('role', 'presentation');
  dialog = el('div', '', 'prologue-card field-guide-card');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'fgTitle');
  dialog.setAttribute('tabindex', '-1');

  const top = el('div', '', 'prologue-top');
  const label = el('span', 'Reference', 'prologue-progress');
  const close = el('button', 'Close', 'btn btn-sm');
  close.type = 'button';
  close.onclick = closeFieldGuide;
  top.append(label, close);

  const heading = el('h2', 'Field Guide', 'font-headline text-2xl sm:text-3xl font-bold');
  heading.id = 'fgTitle';
  dialog.append(top, heading);
  FIELD_GUIDE.forEach(entry => dialog.append(renderEntry(entry)));

  const replayRow = el('div', '', 'pt-2 border-t border-line flex justify-start');
  const replay = el('button', REPLAY_INTRO_LABEL, 'btn btn-sm');
  replay.type = 'button';
  replay.onclick = () => { closeFieldGuide(); replayPrologue(); };
  replayRow.append(replay);
  dialog.append(replayRow);

  overlay.append(dialog);
  document.body.append(overlay);
  document.addEventListener('keydown', onKey, true);
  dialog.focus();
}

export function initFieldGuide() {
  const btn = document.getElementById('fieldGuideBtn');
  if (btn) btn.onclick = openFieldGuide;
}
