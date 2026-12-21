// Field Guide entries and the worked example on the real Case 00 staff table.
import firstClue from '../missions/first-clue.js';

export const FIELD_GUIDE = [
  {
    id: 'what-is-sql',
    title: 'What is SQL?',
    paragraphs: [
      'SQL stands for Structured Query Language. It was invented at IBM in the 1970s so that people could ask questions of stored data without writing a new program each time.',
      'Today it sits behind banks, hospitals, games and most websites. You are learning the same language professionals use. In your world it is how a Reader asks the Records a question.',
      'A database is a set of tables. A table is a grid of rows (things) and columns (facts about them). A query asks the database to show you the rows you care about.',
    ],
  },
  {
    id: 'anatomy',
    title: 'Anatomy of a query',
    lines: [
      { code: 'SELECT name', note: '← what do you want to see?' },
      { code: 'FROM   staff', note: '← which table do you look in?' },
      { code: "WHERE  shift = 'Night'", note: '← keep only the rows that match' },
    ],
    readAs: 'Read it like English: "Show me the name from staff where the shift is Night."',
    example: {
      heading: 'Worked example',
      table: firstClue.tables.staff,
      query: "SELECT name FROM staff WHERE shift = 'Night'",
      result: { cols: ['name'], rows: [['Tom Briggs'], ['Sara Lin']] },
      note: 'Maya Reed is left out because her shift is Day, so she does not match the WHERE condition.',
    },
    orderNote: 'Order matters: SELECT first, then FROM, then WHERE. Text values go in single quotes. Finish the query with a semicolon if you like; it is optional here.',
  },
];

export const REPLAY_INTRO_LABEL = 'Replay the intro';
