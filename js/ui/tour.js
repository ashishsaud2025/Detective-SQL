// Spotlight guided tour for Case 00, stage 1. Steps come from js/story/tour.js.
// The dim layer ignores pointer events so the player can always type and click
// the real controls; only the small tip card accepts clicks.
import { $, el } from '../utils/dom.js';
import { state, subscribe, isSolved, markTourDone } from '../state.js';
import { TOUR_STEPS } from '../story/tour.js';
import { previewRun } from './console.js';
import { arrivalVisible } from './arrival.js';

const TOUR_MISSION = 'first-clue';
const TOUR_STAGE = 0;

let active = false;
let stepIndex = 0;
let spot = null;
let tip = null;
let initialized = false;

const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function currentStep() {
  return TOUR_STEPS[stepIndex];
}

function place() {
  if (!active || !spot || !tip) return;
  const target = document.querySelector(currentStep().selector);
  if (!target) return;
  const r = target.getBoundingClientRect();
  const pad = 6;
  spot.style.left = Math.max(0, r.left - pad) + 'px';
  spot.style.top = Math.max(0, r.top - pad) + 'px';
  spot.style.width = Math.min(window.innerWidth, r.width + pad * 2) + 'px';
  spot.style.height = Math.min(window.innerHeight, r.height + pad * 2) + 'px';

  const cardW = Math.min(340, window.innerWidth - 24);
  tip.style.width = cardW + 'px';
  const cardH = tip.offsetHeight || 160;
  let top = r.bottom + 14;
  if (top + cardH > window.innerHeight - 8) top = r.top - cardH - 14;
  top = Math.max(8, Math.min(top, window.innerHeight - cardH - 8));
  let left = r.left;
  left = Math.max(8, Math.min(left, window.innerWidth - cardW - 8));
  tip.style.left = left + 'px';
  tip.style.top = top + 'px';
}

function focusForStep(step) {
  if (step.advance === 'run') {
    const q = $('q');
    if (q) {
      q.focus();
      const n = q.value.length;
      try { q.setSelectionRange(n, n); } catch { /* not focusable */ }
    }
  } else if (step.advance === 'solved-or-next') {
    const run = $('run');
    if (run && !run.disabled) run.focus();
    else tip.querySelector('[data-tour-next]')?.focus();
  } else {
    tip.querySelector('[data-tour-next]')?.focus();
  }
}

function renderStep() {
  if (!active || !tip) return;
  const step = currentStep();
  const target = document.querySelector(step.selector);
  if (target) {
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  if (step.advance === 'run') {
    const q = $('q');
    if (q && q.value.trim() === '') q.value = step.prefill || '';
  }

  tip.textContent = '';
  tip.setAttribute('aria-label', `Guided tour, step ${stepIndex + 1} of ${TOUR_STEPS.length}`);
  const top = el('div', '', 'flex items-center justify-between gap-2 text-xs text-mute');
  top.append(el('span', `Step ${stepIndex + 1} of ${TOUR_STEPS.length}`, 'font-mono'));
  const skip = el('button', 'Skip tour', 'btn btn-sm');
  skip.type = 'button';
  skip.onclick = finishTour;
  top.append(skip);

  const text = el('p', step.text, 'text-sm text-ink');
  text.id = 'tourText';
  tip.append(top, text);

  if (step.advance !== 'run') {
    const actions = el('div', '', 'flex justify-end gap-2');
    const next = el('button', 'Next', 'btn p btn-sm');
    next.type = 'button';
    next.dataset.tourNext = '1';
    next.onclick = () => goTo(stepIndex + 1);
    actions.append(next);
    tip.append(actions);
  }

  place();
  requestAnimationFrame(place);
  focusForStep(step);
}

function goTo(i) {
  if (!active) return;
  if (i >= TOUR_STEPS.length) return finishTour();
  stepIndex = i;
  const step = currentStep();
  if (step.advance === 'solved-or-next' && isSolved(TOUR_MISSION, TOUR_STAGE)) return finishTour();
  renderStep();
}

function finishTour() {
  if (!active) return;
  active = false;
  window.removeEventListener('scroll', place, true);
  window.removeEventListener('resize', place);
  if (spot) spot.remove();
  if (tip) tip.remove();
  spot = null;
  tip = null;
  markTourDone();
}

function onRun(e) {
  if (!active) return;
  const step = currentStep();
  if (!step || step.advance !== 'run') return;
  e.preventDefault();
  previewRun(e.detail ? e.detail.query : $('q').value);
  goTo(stepIndex + 1);
}

function onKey(e) {
  if (!active || e.key !== 'Escape') return;
  if (e.target && e.target.id === 'q') return; // Esc in the editor is the Tab-escape key
  finishTour();
}

export function startTour() {
  if (active) return;
  active = true;
  stepIndex = 0;
  spot = el('div', '', 'tour-spot');
  spot.setAttribute('aria-hidden', 'true');
  tip = el('div', '', 'tour-tip');
  tip.setAttribute('role', 'dialog');
  tip.setAttribute('aria-modal', 'false');
  document.body.append(spot, tip);
  window.addEventListener('scroll', place, true);
  window.addEventListener('resize', place);
  renderStep();
}

export function maybeStartTour() {
  if (active) return;
  if (!state.story.introSeen || state.story.tourDone) return;
  if (state.missionId !== TOUR_MISSION || state.stage !== TOUR_STAGE) return;
  if (isSolved(TOUR_MISSION, TOUR_STAGE)) return;
  if (arrivalVisible()) return;
  startTour();
}

export function initTour() {
  if (initialized) return;
  initialized = true;
  document.addEventListener('sqld:run', onRun);
  document.addEventListener('keydown', onKey);
  subscribe(reason => {
    if (!active) return;
    if (reason === 'stage') { finishTour(); return; }
    if (reason === 'progress' && isSolved(TOUR_MISSION, TOUR_STAGE)) finishTour();
  });
}
