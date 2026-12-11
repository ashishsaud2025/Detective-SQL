// Splits a query into tokens and strips -- comments. The tokens also feed the
// "which SQL did the player use" checks, so they keep quotes and punctuation.
export function tokenize(sql) {
  const ws = /\s*/y;
  const re = /(<=|>=|<>|!=|=|<|>|\(|\)|,|\*|;|'[^']*'|"[^"]*"|[A-Za-z_][A-Za-z0-9_]*|-?\d+(?:\.\d+)?|\.)/y;
  const out = [];
  let pos = 0;
  while (true) {
    ws.lastIndex = pos; ws.exec(sql); pos = ws.lastIndex; // skip whitespace (incl. trailing)
    while (sql.startsWith('--', pos)) { // line comment: skip to end of line, then more whitespace
      const nl = sql.indexOf('\n', pos);
      pos = nl < 0 ? sql.length : nl;
      ws.lastIndex = pos; ws.exec(sql); pos = ws.lastIndex;
    }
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

export const isStr = x => x[0] === "'" || x[0] === '"';
export const isWord = x => !!x && /^[A-Za-z_]/.test(x);
