# v9.1 status cross-check (2026-12-23)

Live v8 index.html is unchanged and still deployable. No AWS deploy or spend in this round.

| Stage | State | Evidence |
|---|---|---|
| Test count | Done | 301 automated checks, all passing. README, article, facts, style test updated to the actual 301 (288 unit and UI checks plus 10 integration and 3 first-user simulation checks, added 2026-12-23). The style dash check is one aggregated test over all public files, so the count does not change when a docs file is added or missing from a checkout. GitHub Actions reported two fewer checks than local because the repo checkout had two fewer docs markdown files than the local folder; the workflow itself runs the same npm test with no exclusion. The work order said 228 existing tests; that number was stale. |
| Test procedure | Done | Standing 3-layer procedure in docs/test-procedure.md: unit, integration (demo to MCP to seal, due, complaint, delete, paste fallback, handler), first-user simulation in a fresh jsdom context. Simulation is not a real user test; real user testing is still not done. |
| Flaky seal test | Fixed | Complaint seal test waited a fixed 30ms for async crypto digest plus fetch. Under load the draft was built before seals were filled. Test now polls for the sealed badge. |
| 3 Shared engine | Done in preview | shared/engine.mjs, 13 flags, evidence grades A B C, speaker labels never guessed, Korean and English flag text. 30 flag cases plus grade and case tests. |
| 4 Sealer | Done in preview | shared/sealer.mjs canonical JSON, SHA-256, prev chain, tamper and chain verification tests. |
| 5 MCP server | Code done, not deployed | backend/src/mcp.mjs stateless JSON-RPC over streamable HTTP shape, 8 tools with read only, destructive, idempotent annotations, Bearer token hash auth, idempotency keys, 30 per minute and 500 per day rate limit, 401 and 429 tests. backend/src/mcp-handler.mjs is the Lambda Function URL wrapper with 64KB body cap and status only logs. Not done: official MCP SDK dependency, AppSync mutation write path, DynamoDB store, token issue screen. In-memory store is local and demo only. |
| 9 Demo shop | Done in preview | demo/shop/index.html MintMart synthetic demo, D1 BOT_ONLY, D2 BOT_HUMAN_CONFLICT with case number, D3 BOT_NO_COMMITMENT, Export transcript JSON. No public demo token. |
| 6 Path B paste | Done in preview | v9/index.html paste assistant JSON, shared engine analysis, local seal. |
| 2 Amplify backend | Not done | No amplify folder, Auth, Data, Storage, or CDK resources created. Needs sandbox deploy decision and cost check. |
| 7 Due engine | Not done | No Scheduler, Step Functions, or notifier. |
| 8 Front screens | Partial | Paste and demo only. Timeline, token, payment upload, privacy screens not built. |
| 10 Field scenarios | Not done | No new real calls, chats, or payments. |
| 11 Cost and security | Partial | Lint and secret scan clean. No AWS resources changed, billing not rechecked in this round. |
| 13 Docs and video | Not done | Public docs still describe v8. Do not claim v9 or Muse support until gate G1 passes. |
| 14 Freeze and submit | Not done | Deadline 2027-01-15 23:59 PT. |

Honest limits: a seal proves a hash existed before a time. It does not prove authorship, that a conversation happened, or that words are true. Muse direct connection is unproven until a registered connector calls a deployed token endpoint.
