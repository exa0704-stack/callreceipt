# Test procedure (standing, added 2026-12-23)

Every work round runs all three layers, in order. Fix defects, re-run the
full suite, then cross-check against the original work order before
reporting completion.

## Regression testing on every code change

Any code change requires regression testing: re-run the full suite that
passed before the change, not only the tests near the edited code. If a
previously passing check fails, fix it and re-run the full suite again.
Do not report completion while a regression failure remains. The same rule
is recorded in the hackathon pipeline document, so both documents use the
same wording: code change, then regression test.

## 1. Unit tests

Command: cd tests, then npm test. Covers the v8 app rule engine flags
(positive and negative, Korean and English), seal chain, backend core,
presets, style and stage guard tests. Clocks are pinned so results do
not depend on the run date. v9 unit tests live on the v9 branch.

## 2. Integration tests

File: tests/integration.test.mjs, included in npm test. Covers SMS
parse to share payload to backend core share create, read, wrong-token
404, delete, then read 404; seal create and read, chained seals, broken
prev chain incomplete, bad hash and content smuggling 400; complaint
draft with seal chain; oversized body rejection. The store is in-memory
and local. This layer does not prove the deployed environment.

## 3. First-user simulation

File: tests/first-user-sim.test.mjs, included in npm test. A fresh jsdom
context with empty storage enters the v8 app first time and walks the
demo receipt, one vague sentence, and SMS paste by clicking real
buttons.
This is a simulation, not a real user test. Real user testing remains
not done until a person other than the builder uses it and the result
is recorded honestly.

## Reporting

Report the count from the actual run, per layer, with defects found and
fixed, and state that regression testing ran after the last code change.
Never report a layer that was not run. Never call the simulation
a user test.
