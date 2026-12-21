// Arrival scene shown once when a case is opened (see missions' `arrival` field).
import { $, el } from '../utils/dom.js';
import { state, mission, solvedList, caseDone, dismissArrival, forceArrival } from '../state.js';

let visible = false;

/** True while the arrival card is covering the mission panel. */
export const arrivalVisible = () => visible;

export function renderArrival() {
  const card = $('arrivalCard'), missionBox = $('missionSection'), again = $('arrivalAgain');
  const m = mission(), a = m.arrival;
  again.onclick = forceArrival;
  if (!a) {
    visible = false;
    card.classList.add('hidden');
    card.textContent = '';
    missionBox.classList.remove('hidden');
    again.classList.add('hidden');
    return;
  }

  const hasProgress = solvedList(m.id).some(Boolean) || caseDone(m.id);
  const unseen = !state.story.arrivalSeen[m.id];
  const show = !!state.arrivalForced || (unseen && !hasProgress);
  visible = show;
  card.classList.toggle('hidden', !show);
  missionBox.classList.toggle('hidden', show);
  again.classList.toggle('hidden', show);
  if (!show) {
    card.textContent = '';
    return;
  }

  const num = String(m.caseNo).padStart(2, '0');
  const wrap = el('div', '', 'rounded-2xl bg-s1 border border-line p-6 sm:p-8 flex flex-col gap-4');
  const kicker = el('div', '', 'flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider');
  kicker.append(el('span', `Case ${num}`, 'px-3 py-1 rounded-full bg-s3 text-mute'), el('span', `${a.place} · ${a.era}`, 'text-pri'));
  wrap.append(kicker);
  a.lines.forEach(line => wrap.append(el('p', line, 'text-ink max-w-prose')));
  const open = el('button', 'Open the Records', 'btn p self-start');
  open.type = 'button';
  open.onclick = () => dismissArrival(m.id);
  wrap.append(open);
  card.textContent = '';
  card.append(wrap);
}
