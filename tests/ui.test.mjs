// End-to-end UI tests: load the shipped ../index.html in jsdom, drive it
// exactly like a user (pick a demo scenario -> press "Make my receipt"),
// then read the flags and case number back out of the rendered receipt and
// compare them with the gold values in scenarios_ko.json. 20 scenarios.
//
// No network: the page is loaded without a ?r= share id, so the optional
// share-link fetch never fires, and jsdom does not load external resources.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import { indexHtml } from './engine.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const scenarios = JSON.parse(readFileSync(join(here, 'scenarios_ko.json'), 'utf8'));
assert.equal(scenarios.length, 20, 'expected 20 gold scenarios');

function runScenarioInUi(id) {
  const dom = new JSDOM(indexHtml, {
    url: 'https://callreceipt.example/',
    runScripts: 'dangerously',
  });
  const { document } = dom.window;
  const sel = document.getElementById('scenario');
  assert.equal(sel.options.length, 20, 'demo scenario dropdown should list 20 scenarios');
  sel.value = id;
  sel.dispatchEvent(new dom.window.Event('change'));
  document.getElementById('run').click();

  const result = document.getElementById('result');
  // Flags render as `.flag` boxes whose <b> holds the flag code; a clean
  // receipt renders a single `.flag.ok` box saying "No mismatch." instead.
  const flags = [...result.querySelectorAll('.flag:not(.ok) b')].map((b) => b.textContent.trim());
  if (flags.length === 0) {
    assert.match(result.textContent, /No mismatch\./, 'flagless receipt should say "No mismatch."');
  }
  const caseMatch = result.textContent.match(/Case ([A-Z]{2}-\d{4}-\d{4}|none given)/);
  assert.ok(caseMatch, `receipt should show a case number, got: ${result.textContent.slice(0, 200)}`);
  const caseNumber = caseMatch[1] === 'none given' ? null : caseMatch[1];
  dom.window.close();
  return { flags, caseNumber };
}

for (const sc of scenarios) {
  test(`UI 시나리오 ${sc.id}: flags + case number`, () => {
    const { flags, caseNumber } = runScenarioInUi(sc.id);
    assert.deepEqual(flags, sc.gold.flags);
    assert.equal(caseNumber, sc.gold.case_number);
  });
}

test('UI: demo dropdown labels have no undefined', () => {
  const dom = new JSDOM(indexHtml, { url: 'https://callreceipt.example/', runScripts: 'dangerously' });
  const labels = [...dom.window.document.getElementById('scenario').options].map(o => o.textContent);
  assert.equal(labels.length, 20);
  for (const label of labels) assert.doesNotMatch(label, /undefined/);
  dom.window.close();
});
