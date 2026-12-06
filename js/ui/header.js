import { $ } from '../utils/dom.js';
import { totals } from '../state.js';
import { rankFor } from '../config.js';

export function renderHeader() {
  const { solved, all, xp } = totals();
  $('rank').textContent = rankFor(solved);
  $('solvedTxt').textContent = `${solved} / ${all} Solved`;
  $('xp').textContent = `${xp} XP`;
}