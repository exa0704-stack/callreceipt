# v9.1 status cross-check (2026-12-23)

Live v8 index.html is unchanged and still deployable. No AWS deploy or spend in this round.
This table merges the detailed audit of 2026-12-23 into one stages 0 to 14 view.
Earlier records were split across docs/muse-probe.md and this file, and stages
0, 1, 6, and 12 had no rows of their own here.

| Stage | State | Evidence and what remains |
|---|---|---|
| 0 Muse probe | Partial | Public MCP reach and tool calls confirmed. Authorization header storage, persistence across conversations, and write approval count are unproven. Phone records are treated as summary, evidence grade C. Detail in docs/muse-probe.md. |
| 1 Repo safeguards | Partial | lint-public and secret-scan scripts exist, and a planted violation fails the checks. The v8-stable tag, v9 branch, Amplify preview branch, and 0.01 dollar budget alert confirmation are not done. |
| 2 Amplify backend | Not done | No amplify folder, Auth, Data, Storage, or CDK resources created. Needs a sandbox deploy decision and cost check first. |
| 3 Shared engine | Done in preview | shared/engine.mjs, 13 flags, evidence grades A B C, speaker labels never guessed, Korean and English flag text. 30 flag cases plus grade and case tests. |
| 4 Sealer | Done in preview | shared/sealer.mjs canonical JSON, SHA-256, prev chain, tamper and chain verification tests. This is not a server deploy. |
| 5 MCP server | Code done, not deployed | backend/src/mcp.mjs stateless JSON-RPC over streamable HTTP shape, 8 tools with read only, destructive, idempotent annotations, Bearer token hash auth, idempotency keys, 30 per minute and 500 per day rate limit, 401 and 429 tests. backend/src/mcp-handler.mjs is the Lambda Function URL wrapper with 64KB body cap and status only logs. Not done: official MCP SDK dependency, AppSync mutation write path, DynamoDB store, token issue screen. In-memory store is local and demo only. |
| 6 Muse connection, gate G1 | Not done | Only the path B paste screen exists (v9/index.html: paste assistant JSON, shared engine analysis, local seal). A real connector call that records a receipt on screen is unproven, so Muse support must not be claimed. Paste fallback done must not be read as connection done. |
| 7 Due engine | Not done | No Scheduler, Step Functions, or notifier. |
| 8 Front screens | Partial | Paste and demo only. Timeline, token issue and revoke, payment upload, and privacy screens not built. |
| 9 Demo shop | Done in preview | demo/shop/index.html MintMart synthetic demo, D1 BOT_ONLY, D2 BOT_HUMAN_CONFLICT with case number, D3 BOT_NO_COMMITMENT, Export transcript JSON. No public demo token. |
| 10 Field scenarios | Not done | No new real calls, chats, or payments. |
| 11 Cost and security | Partial | Lint and secret scan clean. No AWS resources changed, billing not rechecked in this round. |
| 12 Tests | Partial | 301 automated checks, all passing: 288 unit and UI checks, 10 integration checks, and 3 first-user simulation checks, added 2026-12-23. Standing procedure in docs/test-procedure.md: unit, integration (demo to MCP to seal, due, complaint, delete, paste fallback, handler), first-user simulation in a fresh jsdom context, and regression testing on every code change. Simulation is not a real user test; real user testing is still not done. Integration runs on an in-memory local store and does not prove the deployed environment. Playwright, libfaketime date checks, and MCP Inspector calls are not done. |
| 13 Docs and video | Not done | Public docs still describe v8. Do not claim v9 or Muse support until gate G1 passes. |
| 14 Freeze and submit | Not done | Deadline 2027-01-15 23:59 PT, which is 2027-01-16 16:59 KST. |

## Test count note

README, article, facts, and the style test carry the actual 301. The style
dash check is one aggregated test over all public files, so the count does
not change when a docs file is added or missing from a checkout. GitHub
Actions once reported two fewer checks than local because the repo checkout
had two fewer docs markdown files than the local folder; the workflow itself
runs the same npm test with no exclusion. The work order said 228 existing
tests; that number was stale.

## Flaky seal test note

Fixed. The complaint seal test waited a fixed 30ms for async crypto digest
plus fetch. Under load the draft was built before seals were filled. The
test now polls for the sealed badge.

Honest limits: a seal proves a hash existed before a time. It does not prove authorship, that a conversation happened, or that words are true. Muse direct connection is unproven until a registered connector calls a deployed token endpoint.
