// A mission is plain data: tables, stages and an evidence-board config. No UI code here.
export default {
  id: 'first-clue',
  caseNo: 0,
  title: 'The Case of the Missing Keys',
  emoji: '🔑',
  closing: { culprit: 'Tom Briggs (night janitor)', verdict: 'Tom Briggs found the keys in the supply closet during his night rounds. Case closed.' },
  tables: {
    staff: {
      cols: ['id', 'name', 'role', 'shift'],
      rows: [
        [1, 'Maya Reed', 'Front Desk', 'Day'],
        [2, 'Tom Briggs', 'Janitor', 'Night'],
        [3, 'Sara Lin', 'Security', 'Night'],
      ],
    },
    logbook: {
      cols: ['id', 'name', 'time'],
      rows: [
        [1, 'Maya Reed', 9],
        [2, 'Tom Briggs', 22],
        [3, 'Sara Lin', 22],
      ],
    },
  },
  stages: [
    {
      concept: 'SELECT · FROM',
      story: 'The office keys went missing overnight. Start by looking at everyone on staff.',
      task: 'Show every column of every row in the staff table.',
      learn: 'SELECT chooses what you see, FROM chooses the table. The * wildcard means “all columns”.',
      hints: ["You want every column, and * means “all columns”. Which table holds the people?", "SELECT … FROM staff"],
      hint: 'SELECT * FROM staff',
      requires: ['*'],
      expect: { type: 'count', value: 3 },
      note: 'Three people were on staff that night.' },
    {
      concept: 'WHERE',
      story: 'Only the night shift was in the building after hours. The night janitor checks every room — including the supply closet — during his rounds.',
      task: 'List the names of staff on the night shift.',
      learn: 'WHERE keeps only the rows that match a condition. Text values go in single quotes.',
      hints: ["Filter staff down to those on the night shift, and you only need names.", "SELECT name FROM staff WHERE shift = …"],
      hint: "SELECT name FROM staff WHERE shift = 'Night'",
      requires: ['WHERE'], noHardcode: true,
      expect: { type: 'names', values: ['Tom Briggs', 'Sara Lin'] },
      note: 'Tom Briggs (the night janitor) and Sara Lin worked nights. The janitor found the keys in the supply closet during his rounds.',
    },
  ],
  arrival: {
    place: 'Records Annex',
    era: '3025',
    lines: [
      'Your first morning as a Reader.',
      'The keys to the Annex office went missing overnight. Nobody was supposed to be in the building after hours.',
      'A janitor, a guard and a receptionist were on the books. Ask the Records who was here.',
    ],
  },
  trace: {
    text: 'The keys are back where the janitor says he found them. But one entry in the Annex index was altered at 22:41, and the edit has no author.',
    oddity: 'EDIT MARK DETECTED. edited_by: ▒▒▒▒▒▒▒. Every other log in the building is rounded to the hour. This edit is timed to the minute.',
  },
  shard: { kind: 'place', value: 'Paris', placeholder: true },
  // Config for the Evidence Board graph
  board: {
    defaultNode: 's1',
    suspects: { table: 'staff', key: 'name',
      title: r => `Staff: ${r.name} (${r.role})`, sub: r => `${r.role} · ${r.shift}`, detail: r => `${r.name} works ${r.shift} shift.` },
    logs: { table: 'logbook', who: 'name',
      title: r => `Log #${r.id} · ${r.name}`, sub: r => `${r.name} · ${r.time}:00`, detail: r => `${r.name} badged in at ${r.time}:00.` },
    hub: { label: 'Office', sub: '9:00 – 22:00', linked: log => log.time >= 9,
      detail: 'Everyone on staff badged in through the office door.', query: 'SELECT * FROM staff' },
    contradictions: [],
  },
};
