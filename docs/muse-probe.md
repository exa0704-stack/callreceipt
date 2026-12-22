# Muse probe log (stage 0)

Date: 2026-12-23 KST. Honest record. Items not run are marked not run.

| Item | Result | Evidence |
|---|---|---|
| 0-1 Public no-auth MCP server reachable from the Muse VM | Pass for raw streamable HTTP from the VM shell | POST initialize to https://docs.multibase.io/mcp returned protocolVersion 2025-03-26, serverInfo multibase-kb 1.0.0. tools/list returned read-only tools including search_kb, get_article, list_categories. tools/call list_categories returned category data. Direct Python urllib timed out; curl through the VM proxy worked. This proves network reachability and protocol shape. It does not prove a saved custom connector was created, because no connector was registered in this probe. |
| 0-2 Authorization header stored and sent every time | Not proven | Sending a dummy Authorization Bearer header to the public server was accepted and ignored, which only proves the header can be sent. The custom connector flow stores an API key in secure storage and a helper attaches it as a surrogate; the real value is swapped in only on approved requests to registered hosts. That mechanism is documented in the custom connector setup skill. A live token-requiring CallReceipt endpoint does not exist yet, so end to end header delivery to our own server is untested. |
| 0-3 Connector persists across conversations | Not tested | No connector was registered. |
| 0-4 Approval asked on every write tool | Not tested | The public server tools are read-only. No write tool was called. |
| 0-5 Phone delegation leaves verbatim or summary | Partial, from 2026-12-22 records | The AI assistant call records received by email were summaries with quotes, not verbatim transcripts. Treat capture as summary unless a future call proves verbatim output. |
| 0-6 Web chatbot conversation turn by turn | Not tested | No chatbot task was run in this probe. |
| 0-7 KakaoPay status re-read | Not tested, no payment made | Payment needs the user direct approval. CallReceipt must not execute or query payments; the assistant passes values only. |
| 0-8 Hackathon edit rules | Checked | Official rules: submissions due January 15, 2027 11:59 p.m. PT. Projects remain editable until the deadline. Finalists get one week to revise after feedback. After the deadline projects lock for judging, except the finalist revision window. |

## Path decision

Path A is plausible but not proven. The VM can reach a public streamable HTTP MCP server and call tools. The missing proof is a registered custom connector with a stored Authorization header calling a token-requiring endpoint, plus approval behavior on writes. Build the MCP server so path B paste input uses the same server processing, and keep path B as the fallback until gate G1 passes on the real endpoint.

## Stage 1 safeguards done in this round

- scripts/lint-public.mjs checks forbidden symbols and email addresses in public English docs.
- scripts/secret-scan.mjs checks token, key, private key, bearer value, and personal email patterns.
- CI runs both before tests.
- A personal email default found in backend/template.yaml and backend/README.md was removed. AlertEmail now has no default in the repo.
- Both scripts were verified to fail on planted violations and pass on the cleaned tree.
- Not done: v8-stable tag and v9 branch on GitHub, Amplify preview branch, AWS Budgets 0.01 dollar alert check. Those need GitHub and AWS console actions.
