# Self-check 2026-12-23 (interim, not external verification)

Self-check by the same model. This is not external verification.
Run 2026-12-23 evening KST against a fresh clone of main and the
live site. This is an interim check during stage B. The final
self-check required before any external verification request is
scheduled for 2027-01-13 after stages C and D.

## S1 fresh clone

- git clone of main, HEAD 221d840
- node scripts/lint-public.mjs: clean, exit 0
- node scripts/secret-scan.mjs: clean, exit 0
- tests: npm ci, npm test, 274 pass, 0 fail
  (unit and guards 261, integration 10, first-user simulation 3)
- Simulation is not a real user test. No real user test has been
  run. That item stays missing and is not claimed anywhere.

## S2 defect inputs A1 to A3

- extractCaseNumber refund sentence: 48213
- extractCaseNumber conditional Ref sentence: 48213
- parseSms Chase conditional sentence: company Chase,
  caseNumber 48213, flags include CONDITIONAL

## S3 wording and email grep

One hit, in docs/workorder-status.md line A4, where the evidence
cell quoted the removed phrase itself. No hit in index.html,
README, or article.md, and no email or old deploy wording hit.
The status cell wording was changed after this run so the grep
returns nothing. That change needs upload and a rerun.

## S4 v9 traces on main

shared, demo, and v9 folders absent in the fresh clone.

## S5 live checks

- Live index.html 172,139 bytes, fresh clone 172,137 bytes.
  The only diff line is the footer commit stamp: live 221d840,
  clone placeholder local. Live footer matches main HEAD.
- Cache-Control still public, max-age=3, s-maxage=31536000,
  stale-while-revalidate=31536000. This is the B4 platform
  limit, recorded as partial, not passed.
- POST /seal with bad hash: HTTP 400 invalid_hash
- DELETE /share with unknown id and token: HTTP 404 not_found

## S6 AWS settings

Not run in this check. Alarm and budget were console-checked
earlier on 2026-12-23 (B3, B5). Drift detection (B6) and cost
export still need the AWS console or CLI with account access.

## S7 human scenarios

Done 2026-12-23 except the two items below. The 8 live scenarios
(first entry, record promise, seal, postponement reseal, verify
match and one-character mismatch, complaint draft, share and
delete, calendar file) and the share request body network check
(no sealNonce in the body) passed in a clean browser session.
Still missing: iPhone calendar capture (open the .ics on iPhone
Safari, capture update after postponement and after completion)
and a real user test. Neither is claimed.

## S8 surface consistency

| Surface | Version | Tests | Size | Presets | Video | Alarm | Commit |
|---|---|---|---|---|---|---|---|
| Live app | 8.0, 2026-12-22 | n/a | 172,139 bytes live | n/a | PdoDAQG6U2U in footer link | n/a | 221d840 |
| README | 8.0 | 274 | 172 KB, 1,191 words | 42 | PdoDAQG6U2U | 1,000 per hour | n/a |
| article.md | 8.0 | 274 | 172 KB, 1,185 words | 42 | PdoDAQG6U2U | 1,000 per hour | n/a |
| Builder article live | v8.0 | 274 checks | about 172 KB | 42, 36 numbered, 35 confirmed | not shown in fetched text | 1,000 per hour | stale line, see below |
| Builder project live | not verified in this check, page text fetch returned a loading shell only | 274 per 2026-12-23 console republish report | not verified | not verified | not verified | not verified | not verified |
| Video | 47.4 seconds, unlisted | n/a | n/a | n/a | PdoDAQG6U2U | n/a | filmed before A stage, footer hash in video is older |

Mismatches found:

1. Builder article limits list still says the footer commit label
   is a local placeholder. That stopped being true on
   2026-12-23 when A10 shipped and the live footer showed the
   real commit. The repo article.md needs the same check, then
   the Builder article needs republishing.
2. Builder article seal paragraph says the nonce phrase with
   the word leaves. A4 narrowed the public wording to sealing
   sends only a hash and the time. Repo files pass the S3 grep,
   the published article wording should be aligned at the next
   republish.
3. Video predates the A stage fixes. D3 already requires a
   reshoot from the live origin before submission update.

## Still missing, exact next steps

- Real user test: needs a real person other than the author.
  Cannot be fabricated. Planned after finalist feedback or
  before the 2027-01-13 final self-check if a tester is found.
- B6 drift: needs AWS console or CLI. Deploy the backend stack
  from backend/template.yaml with sam deploy passing AlertEmail
  as a parameter only, then run CloudFormation drift detection
  on the share stack and record IN_SYNC, then retest seal,
  share, and delete live.
- S7 remainder: iPhone calendar capture only, needs the phone.
- S6 cost export: AWS console Cost Explorer, record date and
  billed amount, expect 0 dollars billed with credit use listed
  separately if any.
- Upload this file and the status wording fix, then rerun S1
  to S5 on the new HEAD. Any code or doc change after a final
  self-check restarts that self-check.
