// Run with: npm test. Verifies every mission's hint query solves its own stage.
import { MISSIONS } from '../js/missions/index.js';
import { runQuery } from '../js/engine/sql-engine.js';
import { checkAnswer } from '../js/utils/check.js';

let failed = 0;
for (const m of MISSIONS) {
  m.stages.forEach((s, i) => {
    let problem;
    try { problem = checkAnswer(runQuery(s.hint, m.tables), s.expect, s); } catch (e) { problem = e.message; }
    console.log(`${problem ? '✘' : '✔'} ${m.id} stage ${i + 1}${problem ? ': ' + problem : ''}`);
    if (problem) failed++;
  });
}
process.exit(failed ? 1 : 0);
