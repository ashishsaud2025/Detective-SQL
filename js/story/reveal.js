// Progressive panel reveal: locked placeholder and one-time callouts.
export const PANEL_LOCKED_TEXT = '🔒 Unlocks after your first clue.';

export const PANEL_CALLOUTS = {
  notebook: {
    title: 'Your notebook.',
    text: 'Every solved clue is saved here, so you never have to remember it.',
  },
  board: {
    title: 'The evidence board.',
    text: 'Suspects and records connect here. Click one to see why it matters, then verify it in the console.',
  },
  skills: {
    title: 'Your skills.',
    text: 'Each new SQL idea you learn unlocks here. Come back whenever you want a reminder.',
  },
};

export const PANEL_KEYS = Object.keys(PANEL_CALLOUTS);
