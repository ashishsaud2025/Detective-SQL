import { $ } from '../utils/dom.js';
import { totals } from '../state.js';
import { XP_PER_STAGE, rankFor } from '../config.js';

export function renderHeader() {
  const { solved, all } = totals();
  $('rank').textContent = rankFor(solved);
  $('solvedTxt').textContent = `${solved} / ${all} Solved`;
  $('xp').textContent = `${solved * XP_PER_STAGE} XP`;
}
