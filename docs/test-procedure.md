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

Command: cd tests, then npm test. Covers the rule engine flags (positive
and negative, Korean and English), evidence grades, sealer determinism,
tamper and chain checks, MCP tools, auth, rate limits, and the v8 app.
Clocks are pinned so results do not depend on the run date.

## 2. Integration tests

File: tests/integration.test.mjs, included in npm test. Covers demo
scenarios D1 to D3 through create, flags, seal and verify; case number and
complaint draft; due date computation and overdue state; attach_payment
keeping earlier flags; delete keeping the seal verifiable; paste fallback
matching MCP analysis; chained seals; invalid input rejection; and the
Lambda handler wrapper with auth and the 64KB cap. The store is in-memory
and local. This layer does not prove the deployed environment.

## 3. First-user simulation

File: tests/first-user-sim.test.mjs, included in npm test. A fresh jsdom
context per page with empty storage walks the demo shop, exports the
transcript, pastes it into the v9 screen, and checks flags, case number
and seal. It also checks the default example and the bad JSON error.
This is a simulation, not a real user test. Real user testing remains
not done until a person other than the builder uses it and the result
is recorded honestly.

## Reporting

Report the count from the actual run, per layer, with defects found and
fixed, and state that regression testing ran after the last code change.
Never report a layer that was not run. Never call the simulation
a user test.
