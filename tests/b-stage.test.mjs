// Stage B guards (integrated work order 2026-12-23): B1 no email
// default, B2 CI lint/secret before tests, B3 alarm 3600/1000,
// B7 no v9 code on main, B8 muse-probe moved off main.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');

test('B1 AlertEmail has no default and no personal email in backend', () => {
  const tpl = read('backend/template.yaml');
  const block = tpl.match(/AlertEmail:([\s\S]*?)\nResources:/)[1];
  assert.doesNotMatch(block, /Default:/);
  for (const f of ['backend/template.yaml', 'backend/README.md']) {
    assert.doesNotMatch(read(f), /[A-Za-z0-9._%+-]+@(gmail|naver|kakao|daum)\./, f);
  }
});

test('B2 CI runs lint-public and secret-scan before tests', () => {
  const ci = read('.github/workflows/test.yml');
  const lint = ci.indexOf('node scripts/lint-public.mjs');
  const secret = ci.indexOf('node scripts/secret-scan.mjs');
  const tests = ci.indexOf('npm test');
  assert.ok(lint > -1 && secret > -1 && tests > -1);
  assert.ok(lint < tests && secret < tests, 'guards must run before tests');
});

test('B3/B6 template matches drifted actual alarm, IAM, and CORS', () => {
  const tpl = read('backend/template.yaml');
  assert.match(tpl, /Period: 3600/);
  assert.match(tpl, /Threshold: 1000/);
  assert.doesNotMatch(tpl, /Period: 86400|Threshold: 5000/);
  // B6: console-applied share deletion settings must live in template
  assert.match(tpl, /Action: \[dynamodb:GetItem, dynamodb:PutItem, dynamodb:DeleteItem\]/);
  assert.match(tpl, /AllowMethods: \[GET, POST, DELETE\]/);
  assert.match(tpl, /AllowHeaders: \[content-type, x-delete-token\]/);
});

test('B3 backend README, README, article, facts agree on 1,000 per hour', () => {
  assert.match(read('backend/README.md'), /1,000 in an\s+hour/);
  for (const f of ['README.md', 'article.md', 'docs/facts.md']) {
    assert.match(read(f), /1,000 Lambda invocations per hour/, f);
  }
});

test('B7 main has no v9 code paths', () => {
  for (const p of ['shared', 'demo', 'v9', 'backend/src/mcp.mjs',
    'backend/src/mcp-handler.mjs', 'tests/v9.test.mjs']) {
    assert.equal(existsSync(join(root, p)), false, p + ' must live on v9 branch');
  }
});

test('B8 muse-probe and v9 docs are off main', () => {
  for (const p of ['docs/muse-probe.md', 'docs/v9-status.md', 'docs/v9.1-work-order.md']) {
    assert.equal(existsSync(join(root, p)), false, p);
  }
});
