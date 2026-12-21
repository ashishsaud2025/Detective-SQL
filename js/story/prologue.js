// Prologue screens shown once on first launch (and on "Replay the intro").
// All wording lives here; the overlay in js/ui/prologue.js only renders it.
import firstClue from '../missions/first-clue.js';

export const PROLOGUE = [
  {
    id: 'records',
    title: 'The Records',
    kicker: 'The Akashic Records · 3025',
    paragraphs: [
      'Everything that ever happened is written down somewhere.',
      'Every moment, in every century, is kept in the Records. They never forget and they never change.',
      'You are one of the few people licensed to read them. You are a Reader.',
    ],
    nextLabel: 'Next',
  },
  {
    id: 'tables',
    title: 'Tables',
    paragraphs: [
      'The Records keep everything in tables.',
      'A table is just a grid. Each row is one thing: a person, a visit, a purchase. Each column is one fact about it: a name, a time, a room.',
      'Whatever the century, the Records show it the same way. A door opening in 1911 looks like a door opening today.',
    ],
    table: firstClue.tables.staff,
    nextLabel: 'Next',
  },
  {
    id: 'queries',
    title: 'Queries',
    paragraphs: [
      'You cannot read a billion rows by eye. So you ask questions.',
      "A question written in the Records' own language is called a query. That language is SQL.",
      'A query has two parts: what do you want to see? and where do you want to look?',
    ],
    query: {
      parts: [
        { label: 'what', text: 'SELECT name' },
        { label: 'where', text: 'FROM staff;' },
      ],
    },
    nextLabel: 'Next',
  },
  {
    id: 'edit',
    title: 'The edit',
    paragraphs: [
      'The Records are permanent. That is the whole point of them.',
      'This morning they flagged something impossible: an entry was edited. The entry is dated the night your family died.',
      'Nobody can say who changed it. The Records only know what they hold, and the edit took the answer with it.',
      'You are going to find out. First you need practice. Your first case is small.',
    ],
    nextLabel: 'Open Case 00',
  },
];
