// A mission is plain data: tables, stages and an evidence-board config. No UI code here.
export default {
  id: 'first-clue',
  caseNo: 0,
  title: 'The Case of the Missing Keys',
  emoji: '🔑',
  closing: { culprit: 'The night janitor', verdict: 'The keys were left in the supply closet. Case closed.' },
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
      story: 'The keys were last seen near the night shift. Who was working nights?',
      task: 'List the names of staff on the night shift.',
      learn: 'WHERE keeps only the rows that match a condition. Text values go in single quotes.',
      hints: ["Filter staff down to those on the night shift, and you only need names.", "SELECT name FROM staff WHERE shift = …"],
      hint: "SELECT name FROM staff WHERE shift = 'Night'",
      requires: ['WHERE'], noHardcode: true,
      expect: { type: 'names', values: ['Tom Briggs', 'Sara Lin'] },
      note: 'Tom Briggs and Sara Lin work the night shift.',
    },
  ],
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
