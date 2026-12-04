/** Turn {cols, rows:[[...]]} into [{col: value}, ...] */
export const toObjects = t => t.rows.map(r => Object.fromEntries(t.cols.map((c, i) => [c, r[i]])));
