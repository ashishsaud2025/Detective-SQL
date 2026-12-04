// A skill is mastered when its `unlock` stage is solved. Skills without `unlock` show as locked.
export const SKILLS = [
  { id: 'select-from', tier: 1, label: 'Table Inspection', code: 'SELECT * FROM', unlock: { mission: 'vanished-violin', stage: 0 },
    desc: 'Retrieves every column and row from an evidence table so you can survey all suspects or logs at a glance.', example: 'SELECT * FROM suspects;' },
  { id: 'columns', tier: 1, label: 'Column Projection', code: 'SELECT col1, col2', unlock: { mission: 'vanished-violin', stage: 1 },
    desc: 'Requests only specific columns, keeping evidence output focused on names, rooms or timestamps.', example: 'SELECT name, room FROM keycard_log;' },
  { id: 'where', tier: 2, label: 'Row Filtering', code: 'WHERE', unlock: { mission: 'vanished-violin', stage: 1 },
    desc: 'Narrows a table to rows matching a condition, essential for isolating who was present during the crime window.', example: "SELECT * FROM keycard_log WHERE room = 'Concert Vault';" },
  { id: 'and-or', tier: 2, label: 'Compound Clues', code: 'AND / OR', unlock: { mission: 'vanished-violin', stage: 2 },
    desc: 'Combines several conditions in one WHERE clause to cross-check room and time together.', example: "SELECT name FROM keycard_log WHERE room = 'Concert Vault' AND hour >= 22;" },
  { id: 'order-by', tier: 2, label: 'Timeline Sort', code: 'ORDER BY · LIMIT', unlock: { mission: 'vanished-violin', stage: 3 },
    desc: 'Sorts results with ASC or DESC and caps the row count to reconstruct a timeline.', example: 'SELECT * FROM keycard_log ORDER BY hour DESC LIMIT 3;' },
  { id: 'like', tier: 2, label: 'Pattern Match', code: 'LIKE', unlock: { mission: 'vanished-violin', stage: 4 },
    desc: 'Finds text that contains a pattern, handy when you only remember part of a statement.', example: "SELECT * FROM suspects WHERE alibi LIKE '%Studio%';" },
  { id: 'join', tier: 3, label: 'Cross-Table Linking', code: 'INNER JOIN',
    desc: 'Connects rows across tables, such as suspects and keycard_log, via a shared name. Coming in a future case.', example: 'SELECT s.name, k.room FROM suspects s JOIN keycard_log k ON s.name = k.name;' },
  { id: 'group-by', tier: 3, label: 'Pattern Aggregation', code: 'GROUP BY',
    desc: 'Groups rows by an attribute and counts them, ideal for repeated swipes. Coming in a future case.', example: 'SELECT room, COUNT(*) FROM keycard_log GROUP BY room;' },
];
