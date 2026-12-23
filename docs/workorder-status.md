# Work order status (integrated order, 2026-12-23)

Stage A deployed 2026-12-23, live footer commit matched main HEAD.
Stage B uploaded 2026-12-23: v9 branch and v8-stable tag created
from pre-split HEAD 24eb55d, main HEAD f52daad, Actions 274/274
with lint and secret scan before tests, fresh clone lint and
secret scan clean and no shared, demo, or v9 folders on main.
Builder article and project republished at 274 on 2026-12-23.
Remaining in stage B: B4 platform limit, B6 drift removal, and B9
quota decision. Exact
steps are in docs/b-stage-console-steps.md.
Test count on main after B7 split: 274 (unit and guards 261,
integration 10, first-user simulation 3). Simulation is not a real
user test. Regression: full suite rerun after B changes.
Mutation checks: A1 word boundary removal and A2 condition break
failed their tests, then reverted. B2 scripts exit 1 on planted
violations locally, and the throwaway-branch CI mutation run
failed as expected before tests, then the branch was removed.

| ID | 상태 | 증거 | 확인 명령 또는 방법 | 확인 시각 |
|---|---|---|---|---|
| A1 | 완료 | tests/a-stage.test.mjs A1, mutation failed then reverted | npm test | 2026-12-23 |
| A2 | 완료 | tests/a-stage.test.mjs A2 en/ko pos/neg, mutation failed then reverted | npm test | 2026-12-23 |
| A3 | 완료 | tests/a-stage.test.mjs A3 Chase/Hello | npm test | 2026-12-23 |
| A4 | 완료 | S3 grep = 0 in index/README/article, A4 test; interim self-check docs/selfcheck-20261223.md, Builder article wording alignment still pending republish | grep + npm test | 2026-12-23 |
| A5 | 완료 | sharePayload whitelist, A5 test, UI uses it | npm test | 2026-12-23 |
| A6 | 완료 | fmtSealTime local time plus UTC, receipt and verify screens | npm test | 2026-12-23 |
| A7 | 완료 | complaintDraft numbered seals plus attach line en/ko, A7 test | npm test | 2026-12-23 |
| A8 | 완료 | verify screen chain lines plus chain incomplete, A8 test | npm test | 2026-12-23 |
| A9 | 완료 | README root deploy wording matches amplify.yml baseDirectory | A9 test | 2026-12-23 |
| A10 | 완료 | amplify.yml POSIX stamp, live footer commit matched main HEAD after deploy | live page check | 2026-12-23 |
| B1 | 완료 | AlertEmail has no Default, backend email grep 0, B1 guard test; fresh clone secret-scan clean 2026-12-23 (R5) | fresh clone secret-scan + npm test | 2026-12-23 |
| B2 | 완료 | CI runs lint-public and secret-scan before tests, Actions run at f52daad passed that step then 274/274, local planted violations exit 1, throwaway-branch CI mutation run failed at the lint and secret scan step before tests as expected and the branch was removed | Actions runs + local and CI mutation | 2026-12-23 |
| B3 | 완료 | template Period 3600 Threshold 1000, backend README, README, article, facts all 1,000 per hour, B3 guard tests; console alarm checked 2026-12-23 in ap-southeast-2, OK state, Lambda Invocations sum over 3600 seconds, threshold 1000, so template, console, README, and article agree | console alarm page + grep + npm test | 2026-12-23 |
| B4 | 부분 | Platform limit, not done: customHttp.yml carries no-cache for all paths and index.html and the build copies it, main redeployed 2026-12-23, but live header still public, max-age=3, s-maxage=31536000, stale-while-revalidate=31536000. AWS docs say Amplify Gen 3 static apps do not support customHttp.yml or custom headers; only SSR frameworks can set them, so no-cache cannot be forced in the current static setup. Browser cache stays short at max-age=3. README and article cache limit lines stay as the honest disclosure | live header recheck after redeploy + AWS custom headers doc | 2026-12-23 |
| B5 | 완료 | Existing Gross usage alert checked 2026-12-23, no duplicate created: monthly 1.00 dollar budget, alert when actual cost passes 0.01 dollars (1 percent), email recipient set in console only and verified. Meets the 0.01 dollar alert goal | Budgets console Alerts tab | 2026-12-23 |
| B6 | 부분 | Template now matches drifted actual console settings: IAM dynamodb:DeleteItem for share deletion, Function URL CORS AllowMethods GET/POST/DELETE and AllowHeaders content-type/x-delete-token, locked by B3/B6 guard test. Pending redeploy: sam deploy from template (AlertEmail as parameter only), then CloudFormation drift detection must return IN_SYNC and live seal/share/delete rechecked. Not complete until that evidence exists | npm test + drift status after redeploy | 2026-12-23 |
| B7 | 완료 | v9 branch and v8-stable tag created from pre-split HEAD 24eb55d before deletion, v9 paths deleted from main, integration and simulation rewritten for v8, count 274 in facts, README, article, Builder article and project; fresh clone has no shared, demo, or v9 folders, lint and secret scan clean, Actions 274/274, live footer commit f52daad matches main HEAD | fresh clone ls + Actions + live footer | 2026-12-23 |
| B8 | 완료 | muse-probe corrected and kept on the v9 branch with v9-status, removed from main, B8 guard test; docs/v9.1-work-order.md was never on main | v9 branch + npm test | 2026-12-23 |
| B9 | 부분 | Pending decision: Service Quotas request submitted 2026-12-23 in ap-southeast-2 to raise Lambda Concurrent executions from applied value 10 to 1000, status Pending. If approved, set reserved concurrency 2 and add it to template; if denied, record denial date in README limits | Service Quotas request history | 2026-12-23 |
| C1-C12 | 미완료 | Stage C not started, runs on v9 branch |  |  |
| D1-D6 | 미완료 | Stage D not started |  |  |
