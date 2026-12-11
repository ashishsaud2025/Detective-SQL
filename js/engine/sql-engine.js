// Query entry point used by the console. SQLite executes the query; the token
// scan feeds the answer checks and rejects the shortcuts the lessons rule out.
import { tokenize, isStr } from './tokenize.js';
import { validate } from './validate.js';
import { runSql } from './sqlite.js';

/**
 * @param {string} sql
 * @param {Record<string,{cols:string[],rows:any[][]}>} db mission tables
 * @returns {{cols:string[],rows:any[][],used:string[],strings:string[]}}
 */
export function runQuery(sql, db) {
  const tokens = tokenize(sql);
  validate(tokens);
  const { cols, rows } = runSql(sql, db);
  return {
    cols,
    rows,
    used: tokens.map(x => x.toUpperCase()),
    strings: tokens.filter(isStr).map(x => x.slice(1, -1).toLowerCase()),
  };
}
