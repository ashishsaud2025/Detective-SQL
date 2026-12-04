/**
 * Compare a query result with a stage's expectation. Returns '' when correct, else a message.
 * expect: {type:'count', value:n} | {type:'value', value:x} | {type:'names', column?:'name', values:[...]}
 */
export function checkAnswer(result, expect) {
  if (expect.type === 'count')
    return result.rows.length === expect.value ? '' : `Expected ${expect.value} rows but got ${result.rows.length}. Did you select every row?`;
  if (expect.type === 'value')
    return result.rows.length === 1 && result.rows[0][0] === expect.value ? '' : 'Not quite. Your query should return a single value.';
  const col = expect.column || 'name';
  const i = result.cols.findIndex(c => c.toLowerCase() === col);
  if (i < 0) return `Include the ${col} column in your SELECT so I can read the answer.`;
  const got = result.rows.map(r => r[i]).sort().join('|'), want = expect.values.slice().sort().join('|');
  return got === want ? '' : `The query runs, but the results don’t match the evidence yet. You got ${result.rows.length} row(s); expected ${expect.values.length}. Re-read the task.`;
}
