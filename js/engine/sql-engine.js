// Tiny SQL engine. Supports:
// SELECT [DISTINCT] * | COUNT(*) | col, col  FROM table
//   [WHERE a = 'x' AND/OR (...)  using = != <> < > <= >= LIKE IN(...)]
//   [ORDER BY col [ASC|DESC]] [LIMIT n]
// To add JOIN/GROUP BY later, extend runQuery() here: nothing else needs to change.

function tokenize(sql) {
  const re = /\s*(<=|>=|<>|!=|=|<|>|\(|\)|,|\*|;|'[^']*'|[A-Za-z_][A-Za-z0-9_]*|-?\d+(?:\.\d+)?)/y;
  const out = [];
  let m;
  while (re.lastIndex < sql.length && (m = re.exec(sql))) out.push(m[1]);
  if (re.lastIndex < sql.trimEnd().length)
    throw Error('I don’t recognise the text near “' + sql.slice(re.lastIndex).trim().slice(0, 12) + '”.');
  return out;
}

/** @param {string} sql  @param {Record<string,{cols:string[],rows:any[][]}>} db */
export function runQuery(sql, db) {
  const t = tokenize(sql);
  let p = 0;
  const U = () => (t[p] || '').toUpperCase();
  const eat = w => (U() === w ? (p++, true) : false);
  const need = w => { if (!eat(w)) throw Error('Expected ' + w + ' but found ' + (t[p] ? '“' + t[p] + '”' : 'the end of the query') + '.'); };
  const ident = () => {
    const x = t[p];
    if (!x || !/^[A-Za-z_]/.test(x)) throw Error('Expected a name but found ' + (x ? '“' + x + '”' : 'the end') + '.');
    p++; return x;
  };

  need('SELECT');
  const distinct = eat('DISTINCT');
  let cols = [], count = false;
  if (eat('*')) cols = ['*'];
  else if (U() === 'COUNT') { p++; need('('); need('*'); need(')'); count = true; }
  else { do cols.push(ident()); while (eat(',')); }

  need('FROM');
  const tn = ident().toLowerCase(), tb = db[tn];
  if (!tb) throw Error('There is no table called “' + tn + '”. Try: ' + Object.keys(db).join(', ') + '.');
  const ci = n => {
    const i = tb.cols.indexOf(n.toLowerCase());
    if (i < 0) throw Error('Table ' + tn + ' has no column “' + n + '”. Columns: ' + tb.cols.join(', ') + '.');
    return i;
  };
  const val = () => {
    const x = t[p++];
    if (x === undefined) throw Error('Expected a value at the end of the query.');
    if (x[0] === "'") return x.slice(1, -1);
    if (!isNaN(x)) return +x;
    throw Error('Expected a text value in quotes or a number, but found “' + x + '”.');
  };
  const OPS = { '=': (a, b) => a === b, '!=': (a, b) => a !== b, '<>': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
  const cmp = () => {
    if (eat('(')) { const f = or(); need(')'); return f; }
    const i = ci(ident()), op = U(); p++;
    if (op === 'LIKE') {
      const re = new RegExp('^' + String(val()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i');
      return r => re.test(String(r[i]));
    }
    if (op === 'IN') { need('('); const v = []; do v.push(val()); while (eat(',')); need(')'); return r => v.includes(r[i]); }
    const v = val(), F = OPS[op];
    if (!F) throw Error('Unknown comparison “' + op + '”. Use =, !=, <, >, <=, >=, LIKE or IN.');
    return r => F(r[i], v);
  };
  const and = () => { let f = cmp(); while (eat('AND')) { const a = f, b = cmp(); f = r => a(r) && b(r); } return f; };
  function or() { let f = and(); while (eat('OR')) { const a = f, b = and(); f = r => a(r) || b(r); } return f; }

  let rows = tb.rows.slice();
  if (eat('WHERE')) rows = rows.filter(or());
  if (eat('ORDER')) {
    need('BY'); const i = ci(ident()); const d = eat('DESC'); if (!d) eat('ASC');
    rows.sort((a, b) => (a[i] > b[i] ? 1 : a[i] < b[i] ? -1 : 0) * (d ? -1 : 1));
  }
  let lim = null;
  if (eat('LIMIT')) { lim = +t[p++]; if (isNaN(lim)) throw Error('LIMIT needs a number.'); }
  eat(';');
  if (p < t.length) throw Error('Unexpected “' + t[p] + '”. Check the order: SELECT … FROM … WHERE … ORDER BY … LIMIT.');
  if (lim !== null) rows = rows.slice(0, lim);
  if (count) return { cols: ['COUNT(*)'], rows: [[rows.length]] };

  const idx = cols[0] === '*' ? tb.cols.map((_, i) => i) : cols.map(ci);
  let out = rows.map(r => idx.map(i => r[i]));
  if (distinct) { const s = new Set(); out = out.filter(r => { const k = JSON.stringify(r); return s.has(k) ? false : (s.add(k), true); }); }
  return { cols: idx.map(i => tb.cols[i]), rows: out };
}
