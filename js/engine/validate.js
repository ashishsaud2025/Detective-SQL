// Query rules that a real engine can't enforce for us. SQLite runs the query;
// these checks keep the lessons honest and the errors in plain language.
import { isStr, isWord } from './tokenize.js';

const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);
const CMP = new Set(['=', '!=', '<>', '<', '>', '<=', '>=']);
const BAD_JOIN = ['RIGHT', 'FULL', 'CROSS', 'NATURAL'];
const up = x => (x || '').toUpperCase();

export function validate(t) {
  // nesting depth before each token, so subquery parens don't confuse the scans
  const depth = [];
  let d = 0;
  for (const x of t) { depth.push(d); if (x === '(') d++; else if (x === ')') d = Math.max(0, d - 1); }

  checkShape(t);
  checkJoins(t);
  checkNulls(t);
  checkAggregates(t);
  checkGrouping(t, depth);
}

function checkAggregates(t) {
  for (let i = 2; i < t.length - 1; i++) {
    if (up(t[i]) === 'DISTINCT' && t[i + 1] === '*' && t[i - 1] === '(' && AGG.has(up(t[i - 2])))
      throw Error('COUNT(DISTINCT *) is not allowed. Name a column: COUNT(DISTINCT column).');
  }
}

function checkShape(t) {
  const first = up(t[0]);
  if (first !== 'SELECT' && first !== 'WITH') throw Error('Only SELECT queries run here. Start with SELECT … FROM ….');
  if (t.filter(x => x === ';').length > 1) throw Error('Run one query at a time.');
  const semi = t.indexOf(';');
  if (semi >= 0 && t.slice(semi + 1).length) throw Error('Run one query at a time.');
}

function checkJoins(t) {
  for (let i = 0; i < t.length; i++) {
    if (!BAD_JOIN.includes(up(t[i]))) continue;
    let j = i + 1;
    if (up(t[j]) === 'OUTER' || up(t[j]) === 'INNER') j++;
    if (up(t[j]) === 'JOIN') throw Error('Only INNER JOIN and LEFT JOIN are supported. Use: FROM a JOIN b ON a.col = b.col.');
  }
}

function checkNulls(t) {
  for (let i = 0; i < t.length; i++) {
    const x = up(t[i]), next = up(t[i + 1]), after = up(t[i + 2]);
    if (CMP.has(x) && next === 'NULL') throw Error('Nothing is ever = NULL. To find missing values write: column IS NULL (or IS NOT NULL).');
    if (x === 'IS' && next !== 'NULL' && !(next === 'NOT' && after === 'NULL')) throw Error('After IS write NULL or NOT NULL, e.g. column IS NULL.');
    if (x === 'BETWEEN') {
      const a = t[i + 1];
      if (isStr(a) || isWord(a) || /^-?\d/.test(a || '')) {
        if (up(t[i + 2]) !== 'AND') throw Error('Expected AND but found “' + (t[i + 2] || 'the end of the query') + '” after BETWEEN.');
      }
    }
  }
}

const afterGroup = new Set(['HAVING', 'ORDER', 'LIMIT']);

function checkGrouping(t, depth) {
  const sel = t.findIndex((x, i) => up(x) === 'SELECT' && depth[i] === 0);
  const from = t.findIndex((x, i) => i > sel && up(x) === 'FROM' && depth[i] === 0);
  if (sel < 0 || from < 0) return;
  const group = t.findIndex((x, i) => i > from && up(x) === 'GROUP' && depth[i] === 0);
  const grouped = group >= 0;
  const names = grouped ? groupNames(t, depth, group) : null;

  const items = [];
  let cur = [];
  for (let i = sel + 1; i < from; i++) {
    if (depth[i] === 0 && t[i] === ',') { items.push(cur); cur = []; } else cur.push(t[i]);
  }
  items.push(cur);
  if (up(items[0][0]) === 'DISTINCT') items[0].shift();

  const hasAgg = items.some(it => it.some((x, i) => AGG.has(up(x)) && it[i + 1] === '('));
  const star = items.some(it => it.length === 1 && it[0] === '*');
  if (star && (grouped || hasAgg)) throw Error('SELECT * can’t be combined with GROUP BY or an aggregate. Name the columns you want.');
  if (!grouped || !names) return;

  for (const it of items) {
    if (it.some((x, i) => AGG.has(up(x)) && it[i + 1] === '(')) continue;
    if (up(it[it.length - 2]) === 'AS') it.length -= 2;
    const ref = it.length === 1 && isWord(it[0]) ? it[0] : it.length === 3 && it[1] === '.' && isWord(it[0]) && isWord(it[2]) ? it[2] : null;
    if (!ref) continue; // expressions are left to SQLite
    if (!names.has(up(ref))) throw Error('“' + ref + '” must appear in GROUP BY, or be inside COUNT(), SUM(), AVG(), MIN() or MAX().');
  }
}

function groupNames(t, depth, group) {
  const names = new Set();
  for (let i = group + 1; i < t.length; i++) {
    if (depth[i] !== 0) continue;
    if (afterGroup.has(up(t[i]))) break;
    if (isWord(t[i])) names.add(up(t[i]));
    else if (t[i] !== '.' && t[i] !== ',') return null; // GROUP BY 1, expressions: don't second-guess
  }
  return names;
}
