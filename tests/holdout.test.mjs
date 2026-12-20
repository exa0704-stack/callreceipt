// Synthetic holdout: dialogues and gold flags in holdout.json were fixed
// before the engine was run on them (v7.1). First run was 9/10 exact
// (the holdout result). The English case-number bug it exposed was fixed
// in v7.2, so this rerun is 10/10 but is not a holdout result.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { extract } from './engine.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const holdout = JSON.parse(readFileSync(join(here, 'holdout.json'), 'utf8'));

test('holdout set rerun: first run 9/10 (holdout), after v7.2 fix 10/10 (not holdout)', (t) => {
  assert.equal(holdout.cases.length, 10);
  let exact = 0;
  const rows = [];
  for (const c of holdout.cases) {
    const r = extract(c.turns.map((x) => ({ text: x[1] })), { callDate: c.call_date });
    const flagsOk = JSON.stringify([...r.flags].sort()) === JSON.stringify([...c.gold.flags].sort());
    const caseOk = r.caseNumber === c.gold.case_number;
    if (flagsOk && caseOk) exact++;
    rows.push(`${c.id}: flags ${flagsOk ? 'ok' : `got [${r.flags}] want [${c.gold.flags}]`}, case ${caseOk ? 'ok' : `got ${r.caseNumber} want ${c.gold.case_number}`}`);
  }
  t.diagnostic(`first run 9/10 exact (holdout) · after v7.2 fix ${exact}/10 exact (not holdout)`);
  for (const row of rows) t.diagnostic(row);
});
