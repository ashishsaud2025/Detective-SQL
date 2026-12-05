// Tiny SQL engine. Supports:
// SELECT [DISTINCT] * | col | t.col | COUNT(*) | COUNT/SUM/AVG/MIN/MAX(col)   [AS alias], ...
//   FROM table [alias] [INNER JOIN table [alias] ON cond] ...
//   [WHERE cond] [GROUP BY col, ...] [HAVING cond]
//   [ORDER BY col | aggregate [ASC|DESC], ...] [LIMIT n]
// cond: = != <> < > <= >= LIKE IN(...), NOT, AND / OR, parentheses. Either side of a comparison may be a column.
// Text comparison with = / != / IN ignores case, like LIKE does.

function tokenize(sql) {
  const ws = /\s*/y;
  const re = /(<=|>=|<>|!=|=|<|>|\(|\)|,|\*|;|'[^']*'|"[^"]*"|[A-Za-z_][A-Za-z0-9_]*|-?\d+(?:\.\d+)?|\.)/y;
  const out = [];
  let pos = 0;
  while (true) {
    ws.lastIndex = pos; ws.exec(sql); pos = ws.lastIndex; // skip whitespace (incl. trailing)
    if (pos >= sql.length) break;
    re.lastIndex = pos;
    const m = re.exec(sql);
    if (!m) {
      if (sql[pos] === "'" || sql[pos] === '"') throw Error('Missing closing quote ' + sql[pos] + ' for the text starting at “' + sql.slice(pos, pos + 12) + '”.');
      throw Error('I don’t recognise the text near “' + sql.slice(pos).trim().slice(0, 12) + '”.');
    }
    out.push(m[1]);
    pos = re.lastIndex;
  }
  return out;
}

const isStr = x => x[0] === "'" || x[0] === '"';
const isWord = x => !!x && /^[A-Za-z_]/.test(x);
const norm = v => (typeof v === 'string' ? v.toLowerCase() : v);
const AGGS = ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];
const OUTER = ['LEFT', 'RIGHT', 'FULL', 'CROSS', 'OUTER', 'NATURAL'];
const KEYWORDS = new Set(['SELECT', 'DISTINCT', 'FROM', 'WHERE', 'JOIN', 'INNER', 'ON', 'GROUP', 'BY', 'HAVING', 'ORDER', 'LIMIT',
  'AND', 'OR', 'NOT', 'AS', 'ASC', 'DESC', 'LIKE', 'IN', ...OUTER]);
const OPS = { '=': (a, b) => norm(a) === norm(b), '!=': (a, b) => norm(a) !== norm(b), '<>': (a, b) => norm(a) !== norm(b),
  '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };

/** @param {string} sql  @param {Record<string,{cols:string[],rows:any[][]}>} db */
export function runQuery(sql, db) {
  const t = tokenize(sql);
  let p = 0;
  const U = () => (t[p] || '').toUpperCase();
  const eat = w => (U() === w ? (p++, true) : false);
  const need = w => { if (!eat(w)) throw Error('Expected ' + w + ' but found ' + (t[p] ? '“' + t[p] + '”' : 'the end of the query') + '.'); };
  const ident = () => {
    const x = t[p];
    if (!isWord(x) || KEYWORDS.has(x.toUpperCase())) throw Error('Expected a name but found ' + (x ? '“' + x + '”' : 'the end') + '.');
    p++; return x;
  };
  const refTok = () => { const a = ident(); return eat('.') ? { q: a, n: ident() } : { q: null, n: a }; };
  const isAgg = () => AGGS.includes(U()) && t[p + 1] === '(';
  const parseAgg = () => {
    const fn = U(); p += 2;
    let arg = null;
    if (!eat('*')) arg = refTok();
    else if (fn !== 'COUNT') throw Error(fn + '(*) is not allowed. Use ' + fn + '(column).');
    need(')');
    return { fn, arg };
  };

  // SELECT list (resolved after FROM, when we know the tables)
  need('SELECT');
  const distinct = eat('DISTINCT');
  const items = [];
  do {
    if (eat('*')) items.push({ star: true });
    else if (isAgg()) { const a = parseAgg(); a.alias = eat('AS') ? ident() : null; items.push(a); }
    else { const ref = refTok(); items.push({ ref, alias: eat('AS') ? ident() : null }); }
  } while (eat(','));

  // FROM / JOIN
  need('FROM');
  const scope = []; let width = 0;
  const addTable = () => {
    const tn = ident().toLowerCase(), tb = db[tn];
    if (!tb) throw Error('There is no table called “' + tn + '”. Try: ' + Object.keys(db).join(', ') + '.');
    let a = tn;
    if (eat('AS')) a = ident().toLowerCase();
    else if (isWord(t[p]) && !KEYWORDS.has(U())) a = ident().toLowerCase();
    if (scope.some(s => s.a === a)) throw Error('The name “' + a + '” is used twice. Give one table an alias, e.g. ' + tn + ' x.');
    scope.push({ a, tn, tb, off: width }); width += tb.cols.length;
  };
  const find = ({ q, n }) => {
    const name = n.toLowerCase(), qq = q && q.toLowerCase(), hits = [];
    for (const s of scope) {
      if (qq && s.a !== qq && s.tn !== qq) continue;
      const i = s.tb.cols.indexOf(name);
      if (i >= 0) hits.push(s.off + i);
    }
    if (hits.length === 1) return hits[0];
    if (hits.length > 1) throw Error('Column “' + n + '” exists in more than one table. Write it as table.' + n + '.');
    if (qq && !scope.some(s => s.a === qq || s.tn === qq))
      throw Error('Unknown table name “' + q + '” before the dot. Tables in this query: ' + scope.map(s => s.a).join(', ') + '.');
    if (scope.length === 1) throw Error('Table ' + scope[0].tn + ' has no column “' + n + '”. Columns: ' + scope[0].tb.cols.join(', ') + '.');
    throw Error('There is no column “' + n + '”. Columns: ' + scope.flatMap(s => s.tb.cols.map(c => s.a + '.' + c)).join(', ') + '.');
  };
  const aggFn = ({ fn, arg }) => {
    const i = arg ? find(arg) : -1;
    return g => {
      if (fn === 'COUNT') return g.length;
      const v = g.map(r => r[i]);
      if (!v.length) return null;
      if ((fn === 'SUM' || fn === 'AVG') && v.some(x => typeof x !== 'number')) throw Error(fn + ' only works on number columns.');
      if (fn === 'SUM') return v.reduce((a, b) => a + b, 0);
      if (fn === 'AVG') return Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) / 100;
      return v.reduce((a, b) => ((fn === 'MIN' ? a < b : a > b) ? a : b));
    };
  };

  // conditions (used by ON, WHERE and HAVING)
  let having = false; // in HAVING a condition runs on a group of rows; elsewhere on one row
  const val = () => {
    const x = t[p++];
    if (x === undefined) throw Error('Expected a value at the end of the query.');
    if (isStr(x)) return x.slice(1, -1);
    if (!isNaN(x)) return +x;
    throw Error('Expected a text value in quotes or a number, but found “' + x + '”.');
  };
  const operand = () => {
    if (isAgg()) {
      if (!having) throw Error(U() + '() can’t be used in WHERE. Use GROUP BY … HAVING ' + U() + '(…) instead.');
      return aggFn(parseAgg());
    }
    const i = find(refTok());
    return having ? g => (g[0] ? g[0][i] : null) : r => r[i];
  };
  function cmp() {
    if (eat('(')) { const f = or(); need(')'); return f; }
    if (eat('NOT')) { const f = cmp(); return c => !f(c); }
    const left = operand(), op = U(); p++;
    if (op === 'LIKE') {
      const re = new RegExp('^' + String(val()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i');
      return c => re.test(String(left(c)));
    }
    if (op === 'IN') { need('('); const v = []; do v.push(val()); while (eat(',')); need(')'); const nv = v.map(norm); return c => nv.includes(norm(left(c))); }
    const F = OPS[op];
    if (!F) throw Error('Unknown comparison “' + op + '”. Use =, !=, <, >, <=, >=, LIKE or IN.');
    let right;
    if (isWord(t[p]) && !KEYWORDS.has(U())) right = operand();
    else { const v = val(); right = () => v; }
    return c => F(left(c), right(c));
  }
  function and() { let f = cmp(); while (eat('AND')) { const a = f, b = cmp(); f = c => a(c) && b(c); } return f; }
  function or() { let f = and(); while (eat('OR')) { const a = f, b = and(); f = c => a(c) || b(c); } return f; }

  addTable();
  let rows = scope[0].tb.rows.map(r => r.slice());
  while (true) {
    if (OUTER.includes(U())) throw Error('Only INNER JOIN is supported. Use: FROM a JOIN b ON a.col = b.col.');
    const inner = eat('INNER');
    if (!eat('JOIN')) { if (inner) need('JOIN'); break; }
    addTable(); need('ON');
    const cond = or(), right = scope[scope.length - 1].tb.rows, joined = [];
    for (const l of rows) for (const r of right) { const c = l.concat(r); if (cond(c)) joined.push(c); }
    rows = joined;
  }

  // WHERE / GROUP BY / HAVING / ORDER BY / LIMIT
  if (eat('WHERE')) rows = rows.filter(or());
  let groupBy = null;
  if (eat('GROUP')) { need('BY'); groupBy = []; do groupBy.push(find(refTok())); while (eat(',')); }
  let havingFn = null;
  if (eat('HAVING')) { having = true; havingFn = or(); having = false; }
  const orders = [];
  if (eat('ORDER')) {
    need('BY');
    do {
      const term = isAgg() ? { agg: parseAgg() } : { ref: refTok() };
      const desc = eat('DESC'); if (!desc) eat('ASC');
      orders.push({ ...term, desc });
    } while (eat(','));
  }
  let lim = null;
  if (eat('LIMIT')) { lim = +t[p++]; if (isNaN(lim)) throw Error('LIMIT needs a number.'); }
  eat(';');
  if (p < t.length) throw Error('Unexpected “' + t[p] + '”. Check the order: SELECT … FROM … JOIN … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT.');

  // Evidence for answer checking: which keywords / quoted texts the query used.
  const used = t.map(x => x.toUpperCase());
  const strings = t.filter(isStr).map(x => x.slice(1, -1).toLowerCase());

  // build output
  const aggMode = !!groupBy || !!havingFn || items.some(i => i.fn);
  const allCols = scope.flatMap(s => s.tb.cols);
  const specs = [];
  for (const it of items) {
    if (it.star) {
      if (aggMode) throw Error('SELECT * can’t be combined with GROUP BY or COUNT(). Name the columns you want.');
      allCols.forEach((c, i) => specs.push({ label: c, get: r => r[i] }));
    } else if (it.fn) {
      const f = aggFn(it);
      specs.push({ label: it.alias || it.fn + '(' + (it.arg ? (it.arg.q ? it.arg.q + '.' : '') + it.arg.n : '*') + ')', get: f });
    } else {
      const i = find(it.ref);
      if (aggMode && !(groupBy && groupBy.includes(i)))
        throw Error('“' + it.ref.n + '” must appear in GROUP BY, or be inside COUNT(), SUM(), AVG(), MIN() or MAX().');
      specs.push({ label: it.alias || allCols[i], get: aggMode ? g => g[0][i] : r => r[i] });
    }
  }

  let ctxs = rows; // one context per output row: a row, or a group of rows
  if (aggMode) {
    const map = new Map();
    for (const r of rows) {
      const k = groupBy ? JSON.stringify(groupBy.map(i => r[i])) : '';
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    }
    ctxs = groupBy ? [...map.values()] : [rows];
    if (havingFn) ctxs = ctxs.filter(havingFn);
  }

  let recs = ctxs.map(ctx => ({ ctx, out: specs.map(s => s.get(ctx)) }));
  if (distinct) { const seen = new Set(); recs = recs.filter(r => { const k = JSON.stringify(r.out); return seen.has(k) ? false : (seen.add(k), true); }); }

  const keys = orders.map(o => {
    if (o.agg) {
      if (!aggMode) throw Error('ORDER BY ' + o.agg.fn + '() needs GROUP BY, or an aggregate in the SELECT list.');
      const f = aggFn(o.agg); return { get: r => f(r.ctx), desc: o.desc };
    }
    const oi = o.ref.q ? -1 : specs.findIndex(s => s.label.toLowerCase() === o.ref.n.toLowerCase());
    if (oi >= 0) return { get: r => r.out[oi], desc: o.desc };
    const i = find(o.ref);
    if (aggMode && !(groupBy && groupBy.includes(i))) throw Error('To sort by “' + o.ref.n + '” it must appear in GROUP BY.');
    return { get: aggMode ? r => r.ctx[0][i] : r => r.ctx[i], desc: o.desc };
  });
  if (keys.length) recs.sort((a, b) => {
    for (const k of keys) { const x = k.get(a), y = k.get(b); if (x !== y) return (x > y ? 1 : -1) * (k.desc ? -1 : 1); }
    return 0;
  });
  if (lim !== null) recs = recs.slice(0, lim);
  return { cols: specs.map(s => s.label), rows: recs.map(r => r.out), used, strings };
}