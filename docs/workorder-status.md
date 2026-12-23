# Work order status (integrated order, 2026-12-23)

Stage A done locally, not deployed yet. Live verification (S5-S8) waits for deploy.
Test count: 310. Unit, integration, first-user simulation, and regression
(full suite rerun after fixes) all ran. First-user work is simulation, not a
real user test. Mutation checks: removing the A1 word boundary failed the
A1 test; breaking the A2 English `if` condition failed the A2 test. Both
mutations were reverted and the file restored byte for byte.

| ID | 상태 | 증거 | 확인 명령 또는 방법 | 확인 시각 |
|---|---|---|---|---|
| A1 | 완료 | tests/a-stage.test.mjs A1, mutation failed then reverted | npm test | 2026-12-23 |
| A2 | 완료 | tests/a-stage.test.mjs A2 en/ko pos/neg, mutation failed then reverted | npm test | 2026-12-23 |
| A3 | 완료 | tests/a-stage.test.mjs A3 Chase/Hello | npm test | 2026-12-23 |
| A4 | 완료 | grep never leave = 0 in index/README/article, A4 test | grep + npm test | 2026-12-23 |
| A5 | 완료 | sharePayload whitelist, A5 test, UI uses it | npm test | 2026-12-23 |
| A6 | 완료 | fmtSealTime Dec 23, 3:26 PM (UTC 06:26), receipt and verify screens | npm test | 2026-12-23 |
| A7 | 완료 | complaintDraft numbered seals + attach line en/ko, A7 test | npm test | 2026-12-23 |
| A8 | 완료 | verify screen chain lines + chain incomplete, A8 test | npm test | 2026-12-23 |
| A9 | 완료 | README root deploy wording matches amplify.yml baseDirectory | A9 test | 2026-12-23 |
| A10 | 부분 | amplify.yml stamp anchored to exact markup `id="build-commit">local<`, POSIX sh: `git rev-parse --short HEAD` with fallback `printf %s "$AWS_COMMIT_ID" \| cut -c1-7` (bash `${AWS_COMMIT_ID:0:7}` removed, fails in sh); simulated in sh, footer became `build-commit">abcdef1</span>`; facts.md records variable; live hash vs `git rev-parse --short HEAD` check needs deploy | A10 test + sh simulation, live check pending | 2026-12-23 |
| B1-B9 | 미완료 | Stage B not started in this round |  |  |
| C1-C12 | 미완료 | Stage C not started in this round |  |  |
| D1-D6 | 미완료 | Stage D not started in this round |  |  |
