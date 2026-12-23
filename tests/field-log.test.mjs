// Field log plan guards: 10 scenario types, 2 attempts each,
// US majority, planned rows never presented as results, and every
// phone number copied from the app presets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const log = read('docs/field-log.md');

const TYPES = [
  'Refund delay', 'Moved deadline', 'No case number',
  'Conditional promise', 'Bot only', 'Refusal of an AI caller',
  'IVR only', 'Identity required', 'Conflicting information',
  'Partial refund',
];

function plannedRows() {
  return [...log.matchAll(/^\| (F\d+) \| ([^|]+) \| (US|KR) \| ([^|]+) \| ([^|]+) \|/gm)]
    .map(m => ({
      id: m[1],
      type: m[2].trim(),
      country: m[3],
      company: m[4].trim(),
      channel: m[5].trim(),
    }));
}

test('field log catalogue covers all 10 scenario types', () => {
  for (const type of TYPES) {
    assert.ok(log.includes(`| ${type} |`), 'catalogue missing ' + type);
  }
});

test('field log plans F1 to F20, twice per type, US majority 14 to 6', () => {
  const rows = plannedRows();
  assert.equal(rows.length, 20);
  assert.deepEqual(rows.map(r => r.id),
    Array.from({ length: 20 }, (_, i) => 'F' + (i + 1)));
  for (const type of TYPES) {
    assert.equal(rows.filter(r => r.type === type).length, 2, type);
  }
  assert.equal(rows.filter(r => r.country === 'US').length, 14);
  assert.equal(rows.filter(r => r.country === 'KR').length, 6);
  assert.equal(new Set(rows.map(r => r.company)).size, 20,
    'one attempt per company in this round');
});

test('field log stays honest and phone numbers come from presets', () => {
  assert.match(log, /Planned rows are not\s+real use cases/);
  assert.match(log, /never invents an order, a refund, a\s+deadline, or an account/);
  assert.match(log, /Disclose first/);
  assert.match(log, /marked not run with the reason/);
  const presets = read('index.html');
  for (const row of plannedRows()) {
    const phone = row.channel.match(/Phone ([0-9-]+)/);
    if (phone) {
      assert.ok(presets.includes(`'${phone[1]}'`),
        row.id + ' number not in presets: ' + phone[1]);
    } else {
      assert.equal(row.channel, 'Web chat', row.id);
    }
  }
});
