# CallReceipt facts (single source for public numbers)

Every number in README.md and article.md comes from this file.
tests/style.test.mjs checks that the key numbers below appear in both.
Change a number here first, then update README.md and article.md.

| Fact | Value |
|---|---|
| Version | 8.0 (2026-12-22) |
| App size | index.html 167,401 bytes, about 167 KB |
| Tests | 248 automated checks, all passing, clocks pinned |
| Company presets | 42 total: 24 Korean, 18 US |
| Preset numbers | 36 of 42 carry a number |
| Number confirmation | 35 confirmed on official sources, 1 partially confirmed (Coupang), 6 name only |
| Synthetic demos | 20 Korean scenarios and 6 English examples, all synthetic |
| Seal storage | Hash, previous seal id, and server time only. 400-day TTL |
| Share storage | Receipt quotes and case number, 30 days, then deleted |
| Running cost | $0 billed. $180 AWS credit, $0 used as of 2026-12-22 |
| Backend | Amplify hosting, Lambda Function URL, DynamoDB provisioned 5/5 |
| Abuse alarm | SNS alarm at 1,000 Lambda invocations per hour |
| Holdout check | Synthetic set, first run 9/10 exact, 10/10 after the fix. The rerun is not a holdout result |
| External stat | About 92,100 credit card complaints to the CFPB in 2024 |
| Real use records | 2 genuine cases reconstructed from memory, plus 1 live seal test on 2026-12-22 |
| Live app | https://callreceipt.amplify.app/ |
| Demo video | https://youtu.be/Yq90u91k-yY (older screen, no seal scene yet) |
