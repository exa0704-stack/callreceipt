// Synthetic holdout: dialogues and gold flags in holdout.json were fixed
// before the engine was run on them (v7.1). This test only reports the
// result; the engine must not be tuned to this set after seeing it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { extract } from './engine.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const holdout = JSON.parse(readFileSync(join(here, 'holdout.json'), 'utf8'));

test('holdout: 10 synthetic dialogues, accuracy reported not tuned', (t) => {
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
  t.diagnostic(`holdout exact (flags+case): ${exact}/10`);
  for (const row of rows) t.diagnostic(row);
});
