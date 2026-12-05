/**
 * Compare a query result with a stage's expectation. Returns '' when correct, else a message.
 * expect: {type:'count', value:n} | {type:'value', value:x} | {type:'rows', values:[[...],...]} | {type:'names', column?:'name', values:[...]}
 * stage extras (passed as `rules`, optional):
 *   requires: ['ORDER','LIMIT']  keywords the query must contain
 *   noHardcode: true             the answer values must not be typed in as text
 */
export function checkAnswer(result, expect, rules = {}) {
  const problem = checkResult(result, expect);
  if (problem) return problem;
  const used = result.used || [], strings = result.strings || [];
  const missing = (rules.requires || []).filter(k => !used.includes(k.toUpperCase()));
  if (missing.length) return `Right answer, wrong tool. This clue needs ${missing.join(' and ')} in your query.`;
  if (rules.noHardcode && expect.values && expect.values.some(v => !Array.isArray(v) && strings.includes(String(v).toLowerCase())))
    return 'Nice try! Don’t type the answer into the query. Let the database find it.';
  return '';
}

function checkResult(result, expect) {
  if (expect.type === 'count')
    return result.rows.length === expect.value ? '' : `Expected ${expect.value} rows but got ${result.rows.length}. Did you select every row?`;
  if (expect.type === 'rows') {
    const want = expect.values, f = rs => rs.map(r => JSON.stringify(r)).sort().join('|');
    if (result.cols.length !== want[0].length) return `Expected ${want[0].length} column(s) but got ${result.cols.length}. Check what you SELECT.`;
    return f(result.rows) === f(want) ? '' : `The query runs, but the results don’t match the evidence yet. You got ${result.rows.length} row(s); expected ${want.length}. Check the columns and their order.`;
  }
  if (expect.type === 'value')
    return result.rows.length === 1 && result.rows[0][0] === expect.value ? '' : 'Not quite. Your query should return a single value.';
  const col = expect.column || 'name';
  const i = result.cols.findIndex(c => c.toLowerCase() === col);
  if (i < 0) return `Include the ${col} column in your SELECT so I can read the answer.`;
  const got = result.rows.map(r => r[i]).sort().join('|'), want = expect.values.slice().sort().join('|');
  return got === want ? '' : `The query runs, but the results don’t match the evidence yet. You got ${result.rows.length} row(s); expected ${expect.values.length}. Re-read the task.`;
}