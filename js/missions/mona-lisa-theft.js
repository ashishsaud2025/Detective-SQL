// A mission is plain data: tables, stages and an evidence-board config. No UI code here.
export default {
  id: 'mona-lisa-theft',
  caseNo: 3,
  title: 'The Case of the Missing Mona Lisa',
  emoji: '🖼️',
  closing: {
    culprit: 'Vincenzo Peruggia',
    verdict: 'A former Louvre handyman who believed the painting should be returned to Italy; caught trying to sell it to dealer Alfredo Geri in Florence.'
  },
  tables: {
    staff: {
      cols: ['id', 'name', 'role', 'shift', 'badge'],
      rows: [
        [1, 'Vincenzo Peruggia', 'Handyman / glazier', 'Night', 'B07'],
        [2, 'Louis Béroud', 'Painter (copyist)', 'Day', 'D12'],
        [3, 'Marie Laurent', 'Night guard', 'Day', 'G03'],
        [4, 'Georges Prévost', 'Curator', 'Day', 'C09'],
      ],
    },
    artwork: {
      cols: ['id', 'title', 'artist', 'room', 'on_display'],
      rows: [
        ['A01', 'Mona Lisa', 'Leonardo da Vinci', 'Salon Carré', 1],
        ['A02', 'The Virgin and Child with Saint Anne', 'Leonardo da Vinci', 'Salle des États', 1],
        ['A03', 'The Raft of the Medusa', 'Théodore Géricault', 'Salle Daru', 1],
      ],
    },
    security_log: {
      cols: ['id', 'staff_id', 'room', 'hour'],
      rows: [
        [101, 1, 'Salon Carré', 7],
        [102, 2, 'Salon Carré', 9],
        [103, 1, 'Salle des États', 8],
        [104, 4, 'Salon Carré', 9],
      ],
    },
    sale_attempt: {
      cols: ['id', 'staff_id', 'dealer_city', 'dealer_name', 'date', 'price_asked'],
      rows: [
        ['F01', 1, 'Florence', 'Alfredo Geri', '1913-12-10', 500000],
      ],
    },
  },
  stages: [
    {
      concept: 'SELECT · FROM',
      story: "The Mona Lisa vanished from the Louvre's Salon Carré. Start by opening the staff roster.",
      task: 'Show every column of every row in the staff table.',
      learn: 'SELECT chooses what you see, FROM chooses the table. The * wildcard means “all columns”.',
      hints: ["You want every column, and * means “all columns”. Which table holds the people?", "SELECT … FROM staff"],
      hint: 'SELECT * FROM staff',
      requires: ['*'],
      expect: { type: 'count', value: 4 },
      note: 'Four people were on staff that night.' },
    {
      concept: 'WHERE',
      story: 'The painting hung in the Salon Carré. Three people swiped into that room — who were they?',
      task: 'List the swipe records for the Salon Carré.',
      learn: 'WHERE keeps only the rows that match a condition. Text values go in single quotes.',
      hints: ["Filter the security log down to the Salon Carré and list those rows.", "SELECT … FROM security_log WHERE room = …"],
      hint: "SELECT * FROM security_log WHERE room = 'Salon Carré'",
      requires: ['WHERE'],
      expect: { type: 'count', value: 3 },
      note: 'Peruggia, Béroud and Prévost all swiped into the Salon Carré.' },
    {
      concept: 'JOIN',
      story: 'The theft happened after hours, so only the night-shift staff member in that room is suspicious.',
      task: 'Join the staff roster to the security log and find who was on the night shift and swiped into the Salon Carré.',
      learn: 'JOIN … ON matches rows from two tables. Write table.column when both tables could have a column with that name.',
      hints: ["Join staff to security_log on staff.id = security_log.staff_id, then keep only the night-shift swipes into the Salon Carré.", "SELECT staff.name FROM staff JOIN security_log ON … = … WHERE …"],
      hint: "SELECT staff.name FROM staff JOIN security_log ON staff.id = security_log.staff_id WHERE security_log.room = 'Salon Carré' AND staff.shift = 'Night'",
      requires: ['JOIN', 'WHERE'],
      noHardcode: true,
      expect: { type: 'names', values: ['Vincenzo Peruggia'] },
      note: 'Only Vincenzo Peruggia was on the night shift and swiped into the Salon Carré.' },
    {
      concept: 'LIKE',
      story: 'A witness recalls the thief’s badge started with “B”. Which staff badge matches?',
      task: 'Find the staff member whose badge begins with “B”.',
      learn: 'LIKE matches text patterns. % stands for any run of characters.',
      hints: ["Search the badge column for anything starting with B — put % after the B.", "SELECT name FROM staff WHERE badge LIKE 'B%'"],
      hint: "SELECT name FROM staff WHERE badge LIKE 'B%'",
      requires: ['LIKE'],
      noHardcode: true,
      expect: { type: 'names', values: ['Vincenzo Peruggia'] },
      note: 'Peruggia’s badge B07 matches. The noose tightens.' },
    {
      concept: 'ORDER BY · LIMIT',
      story: 'Two years later, someone tried to fence the painting in Florence. Who made the highest offer?',
      task: 'Join the staff roster to the sale attempt and return the name behind the single highest-priced offer.',
      learn: 'ORDER BY sorts results (add DESC for largest first). LIMIT caps the number of rows.',
      hints: ["Join staff to sale_attempt on staff.id = sale_attempt.staff_id, sort by price_asked descending, then keep one row.", "SELECT staff.name FROM staff JOIN sale_attempt ON … ORDER BY … DESC LIMIT …"],
      hint: "SELECT staff.name FROM staff JOIN sale_attempt ON staff.id = sale_attempt.staff_id ORDER BY sale_attempt.price_asked DESC LIMIT 1",
      requires: ['ORDER', 'LIMIT', 'JOIN'],
      noHardcode: true,
      expect: { type: 'names', values: ['Vincenzo Peruggia'] },
      note: 'Peruggia tried to sell the Mona Lisa to Alfredo Geri in Florence. Case closed!' },
  ],
  arrival: {
    place: 'The Louvre, Paris',
    era: '1911',
    lines: [
      'The Salon Carré is roped off. A pale rectangle shows on the wall where the painting hung.',
      'The newspapers are already calling it the theft of the century.',
      'Open the staff roster first. Then ask the Records who walked through that room.',
    ],
  },
  trace: {
    text: 'Weeks before the theft, someone asked a member of staff what the painting’s frame was made of. The Records hold the conversation.',
    oddity: 'EDIT MARK DETECTED. edited_by: ▒▒▒▒▒▒▒. The staff member’s name is in the entry. The name of the person asking is not.',
  },
  shard: { kind: 'place', value: 'Lyon', placeholder: true },
  // Config for the Evidence Board graph (suspects → logs → crime scene)
  board: {
    defaultNode: 'l101',
    suspects: { table: 'staff', key: 'id',
      title: r => `Suspect: ${r.name} (${r.role})`, sub: r => `${r.role} · ${r.shift}`, detail: r => `Badge ${r.badge}. Works ${r.shift} shift.` },
    logs: { table: 'security_log', who: 'staff_id',
      title: r => `Log #${r.id} · ${r.room}`, sub: r => `Staff #${r.staff_id} · ${r.hour}:00`, detail: r => `Staff #${r.staff_id} swiped into ${r.room} at ${r.hour}:00.` },
    hub: { label: 'Salon Carré', sub: 'Mona Lisa vanished here', linked: log => log.room === 'Salon Carré',
      detail: 'Every keycard swipe into the Salon Carré is linked on the board.', query: "SELECT * FROM security_log WHERE room = 'Salon Carré'" },
    contradictions: [{ logId: 103, after: 2, note: 'Peruggia was also in the Salle des États at 8:00.' }],
  },
};
