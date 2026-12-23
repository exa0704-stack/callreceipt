# Stage B console steps and branch plan (2026-12-23)

Update 2026-12-23: B1, B3, B5, B7, B8 done with evidence in
docs/workorder-status.md. B4 hit a platform limit (see below), B9 is
pending an AWS decision, B6 drift removal and the B2 throwaway-branch
mutation run remain. The steps below stay as the record and the
remaining procedure.

## B7 branch plan (GitHub)

Goal: main matches the live v8 app. v9 work lives on branch `v9`.

1. From current main HEAD, create branch `v9` first, before deleting
   anything from main. The v9 branch keeps shared/, demo/shop/, v9/,
   backend/src/mcp.mjs, backend/src/mcp-handler.mjs, tests/v9.test.mjs,
   docs/muse-probe.md, docs/v9-status.md, docs/v9.1-work-order.md, and
   the v9 versions of tests/integration.test.mjs and
   tests/first-user-sim.test.mjs.
2. Also tag the pre-split main HEAD as `v8-stable` if not tagged yet.
3. Then commit the local B-stage tree to main: v9 paths deleted,
   integration and first-user simulation rewritten for v8, b-stage
   guard tests added, test count 274 in facts, README, article.
4. Verify on a fresh clone (R5): ls shared demo v9 shows no such file,
   lint-public and secret-scan exit 0, tests pass 274.
5. Amplify preview: connect branch `v9` as a preview branch only when
   stage C starts. Do not point the live domain at v9.

Local preservation copy made 2026-12-23 outside the app folder:
v9-branch-archive/ next to callreceipt-app, same relative paths.
It is a safety copy, not a substitute for the GitHub branch.

## B2 mutation proof (GitHub)

Local proof done: both scripts exit 1 on planted violations.
CI proof still needed: push a throwaway branch (not main) with one
planted violation, for example an em dash in README.md, confirm the
Actions run fails at the Public lint and secret scan step before
tests, screenshot or link the run, then delete the branch. Repeat is
not needed for secret-scan if the same step runs both scripts, but
record which script failed.

## B4 cache header (Amplify console)

Result 2026-12-23, partial: customHttp.yml no-cache rules ship with
the build and main was redeployed, but the live header still carries
s-maxage=31536000. AWS docs state Amplify Gen 3 static apps do not
support customHttp.yml or custom headers; only SSR frameworks can
set them. No-cache cannot be forced in the current static setup.
Browser cache is short (max-age=3). Do not claim B4 done. Original
steps kept below in case hosting changes.

1. Amplify console, app callreceipt, Hosting, Custom headers.
2. Add pattern for index.html with Cache-Control: no-cache.
   If the console offers a path pattern, use the root page and
   index.html patterns the console accepts.
3. Save, redeploy main, wait for success.
4. Evidence: curl -sI https://callreceipt.amplify.app/ shows no
   s-maxage=31536000. Save the output with date in docs/evidence/.
5. Only then rewrite the README and article cache limit lines to
   match the measured header, and record in docs/facts.md whether
   the header file in the repo or the console setting is the source.

## B5 Budgets 0.01 dollar alert (AWS console)

Done 2026-12-23: the existing Gross usage alert already alerts at
0.01 dollars actual cost on a monthly 1.00 dollar budget, recipient
verified in console. No duplicate was created. Original steps:
1. Billing and Cost Management, Budgets, Create budget, Cost budget.
2. Amount 0.01 USD monthly, alert at 100 percent of actual cost.
3. Email recipient: the account owner address, entered in the
   console only, never committed to the repo.
4. Evidence: console screenshot with personal data masked, plus the
   confirmation or first alert email screenshot, in docs/evidence/.
5. Note: a pre-credit usage alert was created 2026-12-15. Check
   whether it already meets this before creating a duplicate.

## B6 drift removal (SAM deploy plus drift check)

Console-applied changes exist (share deletion code, IAM, CORS, alarm,
build command stamp). Template now carries the same settings,
including alarm Period 3600 and Threshold 1000.

1. In a Codespace or local shell with AWS credentials for the
   free-plan account, region ap-southeast-2:
   cd backend, sam build, then sam deploy with stack name
   callreceipt-share, parameter AlertEmail passed at deploy time
   only, capabilities CAPABILITY_IAM.
2. CloudFormation console or CLI: detect drift on the stack, then
   read the drift status. Evidence is IN_SYNC with date.
3. After deploy, re-run live checks: seal create and read, bad hash
   400, share create, wrong delete token 404, delete 200, read 404,
   footer commit hash still matches main HEAD, billing still $0.
4. Risk: deploy replaces the function code with backend/src. That
   folder no longer contains the v9 MCP files on main, which is
   intended. Handler and core are the live share and seal code.

## B9 Lambda concurrency limit increase (AWS console)

Submitted 2026-12-23: Concurrent executions 10 to 1000 in
ap-southeast-2, status Pending. On approval set reserved
concurrency 2; on denial record the date in README. Original steps:
1. Service Quotas, Lambda, Concurrent executions, request increase.
   Free request. Suggested target: enough that reserved concurrency
   2 leaves the unreserved pool AWS requires (ask for 100 if the
   form allows, otherwise the smallest value above the current 10
   that AWS accepts).
2. Evidence: request screenshot with date in docs/evidence/.
3. If approved: set reserved concurrency 2 on the share function,
   add it to backend/template.yaml in the same round, redeploy,
   drift check again.
4. If denied: record the denial date in README limits and keep the
   alarm plus emergency throttle wording as is.
