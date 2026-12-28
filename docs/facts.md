# CallReceipt facts (single source for public numbers)

Every number in README.md and article.md comes from this file.
tests/style.test.mjs checks that the key numbers below appear in both.
Change a number here first, then update README.md and article.md.

| Fact | Value |
|---|---|
| Version | 8.0 (2026-12-22) |
| App size | index.html 172,137 bytes, about 172 KB |
| Tests | 277 automated checks, all passing, clocks pinned |
| Company presets | 42 total: 24 Korean, 18 US |
| Preset numbers | 36 of 42 carry a number |
| Number confirmation | 35 confirmed on official sources, 1 partially confirmed (Coupang), 6 name only |
| Synthetic demos | 20 Korean scenarios and 6 English examples, all synthetic |
| Seal storage | Hash, previous seal id, and server time only. 400-day TTL |
| Share storage | Receipt quotes and case number, 30 days, then deleted; creator can delete early with a one-time token, only its SHA-256 hash stored |
| Running cost | $0 billed. $180 AWS credit, $0 used as of 2026-12-22 |
| Backend | Amplify hosting, Lambda Function URL, DynamoDB provisioned 5/5 |
| Reserved concurrency | 2 (account Lambda limit 1000) |
| Cache header | Cache-Control: no-cache, s-maxage=0 |
| Share deletion | DynamoDB DeleteItem via CORS DELETE with x-delete-token header |
| Abuse alarm | SNS alarm at 1,000 Lambda invocations per hour |
| Holdout check | Synthetic set, first run 9/10 exact, 10/10 after the fix. The rerun is not a holdout result |
| External stat | About 92,100 credit card complaints to the CFPB in 2024 |
| Real use records | 2 genuine cases reconstructed from memory; 2026-12-22 AI assistant calls: KT, Hanjin, GS SHOP, T-Mobile reference 301784360 succeeded, Shinhan/Hyundai/Samsung Card/Chase refused, FedEx IVR only; plus 1 live seal test. Author did not place these calls and nothing was resolved |
| Field log | 20 answered cases by public web chat; 10 blocked attempts received no answer; 14 reserve answers sealed 2026-12-28 as F21 to F28 and F29, F31, F32, F33, F35, F36; no case number issued in any answered chat |
| Build commit | Footer commit stamped at build time by `git rev-parse --short HEAD`, falling back to Amplify `AWS_COMMIT_ID` first 7 chars via POSIX cut, verified in Amplify docs 2026-12-23 |
| Live app | https://callreceipt.amplify.app/ |
| Demo video | https://youtu.be/PdoDAQG6U2U |
