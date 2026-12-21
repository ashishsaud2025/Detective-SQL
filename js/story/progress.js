// Story progress flags and their safe defaults (pure logic, no DOM).
export const STORY_DEFAULTS = {
  introSeen: false,
  tourDone: false,
  panelsRevealed: false,
  arrivalSeen: {},
  calloutsSeen: {},
};

const PANEL_KEYS = ['notebook', 'board', 'skills'];

/** True when at least one stage has been solved in any case. */
export function hasSolvedStages(progress) {
  return Object.values(progress || {}).some(a => Array.isArray(a) && a.some(Boolean));
}

/**
 * Build the story object for a saved profile. A profile that already has solved
 * stages predates the story layer, so it skips the prologue/tour and sees every
 * panel immediately. Any story fields that are already present are preserved.
 */
export function normalizeStory(raw, progress) {
  const returning = hasSolvedStages(progress);
  const s = raw && typeof raw === 'object' ? raw : {};
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const bool = (value, fallback) => (typeof value === 'boolean' ? value : fallback);
  const callouts = returning ? Object.fromEntries(PANEL_KEYS.map(k => [k, true])) : {};
  return {
    introSeen: bool(s.introSeen, returning),
    tourDone: bool(s.tourDone, returning),
    panelsRevealed: bool(s.panelsRevealed, returning),
    arrivalSeen: { ...obj(s.arrivalSeen) },
    calloutsSeen: { ...callouts, ...obj(s.calloutsSeen) },
  };
}
