import test from 'node:test';
import assert from 'node:assert/strict';
import { createHistory } from '../js/utils/history.js';
import { indentEdit, insertEdit } from '../js/utils/editor.js';

const apply = (v, e) => v.slice(0, e.from) + e.text + v.slice(e.to);

test('history: up/down walk through queries and restore the draft', () => {
  const h = createHistory();
  h.push('SELECT 1'); h.push('SELECT 2'); h.push('SELECT 3');
  assert.equal(h.prev('half typed'), 'SELECT 3');
  assert.equal(h.prev('x'), 'SELECT 2');
  assert.equal(h.prev('x'), 'SELECT 1');
  assert.equal(h.prev('x'), null, 'oldest reached');
  assert.equal(h.next(), 'SELECT 2');
  assert.equal(h.next(), 'SELECT 3');
  assert.equal(h.next(), 'half typed', 'draft comes back');
  assert.equal(h.next(), null);
});
test('history: ignores blanks and consecutive duplicates, caps its size', () => {
  const h = createHistory([], 3);
  h.push('  '); h.push('a'); h.push('a'); h.push('b'); h.push('c'); h.push('d');
  assert.deepEqual(h.list(), ['b', 'c', 'd']);
  assert.equal(createHistory().prev(''), null, 'empty history');
  assert.deepEqual(createHistory(['x', 5, '', 'y']).list(), ['x', 'y'], 'bad saved data is dropped');
});
test('Tab inserts two spaces at a caret', () => {
  const v = 'SELECT *', e = indentEdit(v, 3, 3);
  assert.equal(apply(v, e), 'SEL  ECT *');
  assert.equal(e.selStart, 5);
});
test('Tab on a multi-line selection indents every line, Shift+Tab undoes it', () => {
  const v = 'SELECT *\nFROM a\nWHERE x', sel = [2, 18];
  const e = indentEdit(v, ...sel);
  const v2 = apply(v, e);
  assert.equal(v2, '  SELECT *\n  FROM a\n  WHERE x');
  const back = indentEdit(v2, e.selStart, e.selEnd, true);
  assert.equal(apply(v2, back), v);
});
test('Shift+Tab works on a lone caret and never eats real text', () => {
  assert.equal(apply('  FROM a', indentEdit('  FROM a', 5, 5, true)), 'FROM a');
  assert.equal(apply(' x', indentEdit(' x', 1, 1, true)), 'x');
  assert.equal(apply('x', indentEdit('x', 1, 1, true)), 'x');
});
test('a selection ending at the start of a line leaves that line alone; blank lines stay blank', () => {
  assert.equal(apply('a\nb\nc', indentEdit('a\nb\nc', 0, 4)), '  a\n  b\nc');
  assert.equal(apply('a\n\nb', indentEdit('a\n\nb', 0, 4)), '  a\n\n  b');
});
test('inserting a column adds a space only when needed', () => {
  assert.equal(apply('SELECT', insertEdit('SELECT', 6, 6, 'name')), 'SELECT name');
  assert.equal(apply('SELECT ', insertEdit('SELECT ', 7, 7, 'name')), 'SELECT name');
  assert.equal(apply('', insertEdit('', 0, 0, 'name')), 'name');
  assert.equal(apply('a, ', insertEdit('a, ', 3, 3, 'b')), 'a, b');
  assert.equal(apply('x = y', insertEdit('x = y', 4, 5, 'name')), 'x = name', 'replaces a selection');
});