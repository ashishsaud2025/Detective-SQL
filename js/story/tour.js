// Guided first-query tour for Case 00, stage 1. Steps are data only:
// `selector` points at an element in index.html, `advance` is 'next' (Next
// button), 'run' (player presses Run Query) or 'solved-or-next' (stage solved).
export const TOUR_STEPS = [
  {
    id: 'mission',
    selector: '#title',
    advance: 'next',
    text: 'This is your case. The story tells you what happened. The task tells you what to find. The 💡 line teaches the one idea you need.',
  },
  {
    id: 'console',
    selector: '#q',
    advance: 'run',
    prefill: 'SELECT * FROM staff',
    text: "This is the console. Type queries here. I've typed your first one for you: SELECT * FROM staff. Press Run Query.",
  },
  {
    id: 'result',
    selector: '#res',
    advance: 'next',
    text: 'That is your answer. Three rows: one for each person on staff. * means "every column" and staff is the table.',
  },
  {
    id: 'hint',
    selector: '#hint',
    advance: 'next',
    text: 'Stuck? Hints come in three levels: a nudge, then a skeleton, then the full query. Each level costs 20 XP, so try on your own first.',
  },
  {
    id: 'finish',
    selector: '#task',
    advance: 'solved-or-next',
    text: 'Now try the task. Show every column of every row in the staff table. You just did it, so press Run Query again to check your answer.',
  },
];
