// Pure text-editing helpers for the query editor (no DOM), so they can be tested in Node.
// Each returns an edit: replace value.slice(from, to) with `text`, then select selStart..selEnd.
const INDENT = '  ';

/** Tab / Shift+Tab. A caret inserts two spaces; a selection (or Shift+Tab) indents or outdents every touched line. */
export function indentEdit(value, start, end, outdent = false) {
  if (!outdent && start === end) return { from: start, to: end, text: INDENT, selStart: start + INDENT.length, selEnd: start + INDENT.length };
  const lastChar = end > start && value[end - 1] === '\n' ? end - 1 : end; // a selection ending at a line start does not touch that line
  const from = value.lastIndexOf('\n', start - 1) + 1;
  const nl = value.indexOf('\n', lastChar);
  const to = nl < 0 ? value.length : nl;
  const lines = value.slice(from, to).split('\n');
  const out = lines.map(l => (outdent ? l.replace(/^( {1,2}|\t)/, '') : l ? INDENT + l : l));
  const delta = lines.map((l, i) => out[i].length - l.length); // + when indented, − when outdented
  const selStart = Math.max(from, start + delta[0]);
  const selEnd = Math.max(selStart, end + delta.reduce((a, b) => a + b, 0));
  return { from, to, text: out.join('\n'), selStart, selEnd };
}

/** Insert a name (e.g. a column) at the caret, adding a space when it would otherwise glue onto a word. */
export function insertEdit(value, start, end, text) {
  const glue = start > 0 && /[A-Za-z0-9_'")]/.test(value[start - 1]);
  const t = (glue ? ' ' : '') + text;
  return { from: start, to: end, text: t, selStart: start + t.length, selEnd: start + t.length };
}