// SQLite (sql.js, WebAssembly) behind the app's tiny query interface. The
// database is built in memory from a mission's tables and cached per mission.
const node = typeof process === 'object' && !!process.versions?.node;
let SQL = null;
let loadError = null;
try {
  const init = node ? (await import('../../vendor/sql.js/sql-wasm.js')).default : globalThis.initSqlJs;
  if (!init) throw new Error('sql.js is not loaded');
  SQL = await init(node ? {} : { locateFile: f => new URL('../../vendor/sql.js/' + f, import.meta.url).href });
} catch (e) {
  loadError = e;
}

const cache = new WeakMap();

export function runSql(sql, tables) {
  if (loadError) throw Error('The SQL engine could not start. Open the app through a web server (npm start) rather than from a file.');
  const db = database(tables);
  let stmt = null;
  try {
    stmt = db.prepare(toSqlite(sql));
    const cols = stmt.getColumnNames();
    const rows = [];
    while (stmt.step()) rows.push(stmt.get());
    return { cols, rows };
  } catch (e) {
    throw Error(friendly(e, tables));
  } finally {
    if (stmt) stmt.free();
  }
}

function database(tables) {
  let db = cache.get(tables);
  if (!db) { db = build(tables); cache.set(tables, db); }
  return db;
}

function build(tables) {
  const db = new SQL.Database();
  for (const [name, t] of Object.entries(tables)) {
    const types = t.cols.map((_, i) => columnType(t.rows, i));
    db.run('CREATE TABLE ' + quote(name) + ' (' + t.cols.map((c, i) => quote(c) + ' ' + types[i]).join(', ') + ')');
    const insert = db.prepare('INSERT INTO ' + quote(name) + ' VALUES (' + t.cols.map(() => '?').join(', ') + ')');
    for (const row of t.rows) insert.run(row.map(v => (v === undefined ? null : v)));
    insert.free();
  }
  return db;
}

// Text columns compare without case, matching what the lessons teach.
function columnType(rows, i) {
  let text = false, real = false;
  for (const row of rows) {
    const v = row[i];
    if (v === null || v === undefined) continue;
    if (typeof v === 'number') { if (!Number.isInteger(v)) real = true; } else text = true;
  }
  return text ? 'TEXT COLLATE NOCASE' : real ? 'REAL' : 'INTEGER';
}

const quote = name => '"' + String(name).replace(/"/g, '""') + '"';

// Double quotes are text in these lessons, not identifiers.
function toSqlite(sql) {
  let out = '', i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (sql.startsWith('--', i)) {
      const nl = sql.indexOf('\n', i);
      const end = nl < 0 ? sql.length : nl;
      out += sql.slice(i, end); i = end;
    } else if (c === "'" || c === '"') {
      const close = sql.indexOf(c, i + 1);
      const end = close < 0 ? sql.length : close + 1;
      if (c === "'") out += sql.slice(i, end);
      else out += "'" + sql.slice(i + 1, end - 1).replace(/'/g, "''") + "'";
      i = end;
    } else { out += c; i++; }
  }
  return out;
}

function friendly(e, tables) {
  const msg = String((e && e.message) || e);
  let m;
  if ((m = msg.match(/ambiguous column name: (.+)/i))) return 'Column “' + m[1] + '” exists in more than one table. Write it as table.' + m[1] + '.';
  if ((m = msg.match(/misuse of aggregate(?: function)?:? (\w+)/i))) return m[1].toUpperCase() + '() can’t be used in WHERE. Use GROUP BY … HAVING ' + m[1].toUpperCase() + '(…) instead.';
  if ((m = msg.match(/no such table: (.+)/i))) return 'There is no table called “' + m[1] + '”. Try: ' + Object.keys(tables).join(', ') + '.';
  if ((m = msg.match(/no such column: (.+)/i))) return 'There is no column called “' + m[1] + '”. Check the names after SELECT, WHERE and ON.';
  if (/DISTINCT aggregates must have exactly one argument/i.test(msg)) return 'COUNT(DISTINCT *) is not allowed. Name a column: COUNT(DISTINCT column).';
  if (/incomplete input/i.test(msg)) return 'The query is incomplete. Check that every SELECT, FROM and ON has what it needs.';
  if ((m = msg.match(/near "(.+)": syntax error/i))) return 'I couldn’t read the query near “' + m[1] + '”. Check the order: SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT.';
  return msg;
}
