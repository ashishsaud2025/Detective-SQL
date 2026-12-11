export const XP_PER_STAGE = 100;
export const HINT_COST = 20;   // XP lost per hint level used before solving a clue
export const HINT_LEVELS = 3;  // 1 = nudge, 2 = structure, 3 = full query
export const RANKS = [
  { min: 0, name: 'Rookie' },
  { min: 1, name: 'Junior Inspector' },
  { min: 3, name: 'Inspector' },
  { min: 5, name: 'Senior Inspector' },
  { min: 8, name: 'Chief Inspector' },
];
export const rankFor = solved => [...RANKS].reverse().find(r => solved >= r.min).name;
export const TIER_NAMES = { 1: 'Tier I · Foundations', 2: 'Tier II · Filtering & Logic', 3: 'Tier III · Relational Mastery', 4: 'Tier IV · Missing Evidence' };