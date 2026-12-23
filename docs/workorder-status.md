# Work order status (integrated order, 2026-12-23)

Stage A deployed 2026-12-23, live footer commit matched main HEAD.
Stage B local code and docs done 2026-12-23, not yet uploaded.
Console items B4, B5, B6, B9 and GitHub items in B2 and B7 are not
done; exact steps are in docs/b-stage-console-steps.md.
Test count on main after B7 split: 274 (unit and guards 261,
integration 10, first-user simulation 3). Simulation is not a real
user test. Regression: full suite rerun after B changes.
Mutation checks: A1 word boundary removal and A2 condition break
failed their tests, then reverted. B2 scripts exit 1 on planted
violations locally; CI mutation run on a throwaway branch pending.

| ID | 상태 | 증거 | 확인 명령 또는 방법 | 확인 시각 |
|---|---|---|---|---|
| A1 | 완료 | tests/a-stage.test.mjs A1, mutation failed then reverted | npm test | 2026-12-23 |
| A2 | 완료 | tests/a-stage.test.mjs A2 en/ko pos/neg, mutation failed then reverted | npm test | 2026-12-23 |
| A3 | 완료 | tests/a-stage.test.mjs A3 Chase/Hello | npm test | 2026-12-23 |
| A4 | 완료 | grep never leave = 0 in index/README/article, A4 test | grep + npm test | 2026-12-23 |
| A5 | 완료 | sharePayload whitelist, A5 test, UI uses it | npm test | 2026-12-23 |
| A6 | 완료 | fmtSealTime local time plus UTC, receipt and verify screens | npm test | 2026-12-23 |
| A7 | 완료 | complaintDraft numbered seals plus attach line en/ko, A7 test | npm test | 2026-12-23 |
| A8 | 완료 | verify screen chain lines plus chain incomplete, A8 test | npm test | 2026-12-23 |
| A9 | 완료 | README root deploy wording matches amplify.yml baseDirectory | A9 test | 2026-12-23 |
| A10 | 완료 | amplify.yml POSIX stamp, live footer commit matched main HEAD after deploy | live page check | 2026-12-23 |
| B1 | 부분 | AlertEmail has no Default, backend email grep 0, secret-scan exit 0 locally, B1 guard test; fresh-clone check after upload pending (R5) | secret-scan + npm test | 2026-12-23 |
| B2 | 부분 | CI runs lint-public and secret-scan before tests, B2 guard test, local planted violations exit 1; Actions run evidence and throwaway-branch mutation run pending | workflow file + local mutation | 2026-12-23 |
| B3 | 부분 | template Period 3600 Threshold 1000, backend README, README, article, facts all 1,000 per hour, B3 guard tests; console alarm value check pending (with B6) | grep + npm test | 2026-12-23 |
| B4 | 미완료 | Console custom header steps in docs/b-stage-console-steps.md; live header still to measure | curl -sI after console change |  |
| B5 | 미완료 | Budgets 0.01 dollar steps in docs/b-stage-console-steps.md; check 2026-12-15 alert first | console plus email evidence |  |
| B6 | 미완료 | sam deploy and drift IN_SYNC steps in docs/b-stage-console-steps.md | drift status after deploy |  |
| B7 | 부분 | v9 paths removed from local main tree, preserved in v9-branch-archive safety copy, integration and simulation rewritten for v8, count 274 in facts, README, article, B7 guard test; GitHub v9 branch creation from pre-split HEAD and fresh-clone check pending | ls shared demo v9, npm test | 2026-12-23 |
| B8 | 부분 | muse-probe corrected and moved to v9 archive with v9-status and v9.1 work order, B8 guard test; lands on GitHub v9 branch with B7 | archive file + npm test | 2026-12-23 |
| B9 | 미완료 | Service Quotas request steps in docs/b-stage-console-steps.md | request evidence, then README or template update |  |
| C1-C12 | 미완료 | Stage C not started, runs on v9 branch |  |  |
| D1-D6 | 미완료 | Stage D not started |  |  |
