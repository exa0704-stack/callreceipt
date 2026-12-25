# CallReceipt backend: share links + seal chain

Seal chain (P1 local, not yet deployed): `POST /seal` with
`{"hash":"<64 hex>","prev":null,"v":1}` stores only the hash, the
previous seal id, and the server time (`sealedAt`, UTC) in the same
DynamoDB table (`pk=SEAL#<hash>`), TTL 400 days. Re-sealing the same
hash returns the original record (first seal wins). `GET /seal/{hash}`
returns the seal and its chain, newest first, with `chainComplete`.
Body cap 1 KB, unknown fields rejected (400), CORS locked to
https://callreceipt.amplify.app by the Function URL config. Logic is in
`src/core.mjs` (dependency-free, unit-tested with a fake store in
`tests/backend.test.mjs`); `src/handler.mjs` only adapts DynamoDB.
A seal proves the hash existed by `sealedAt`. It does not prove who
wrote the receipt, that a call happened, or that the content is true.
Reserved concurrency is set to 2 in `template.yaml` (account Lambda
limit is 1000). The invocation alarm and
the emergency throttle below are the additional guardrails.
 Deploying the seal
routes is a code-only update of the existing function (same table, same
IAM GetItem/PutItem/DeleteItem); verify with the curl examples at the bottom after
the share examples, then capture the billing screen ($0) as evidence.

Architecture: Browser -> Lambda Function URL (no API Gateway) -> DynamoDB
provisioned 5 RCU / 5 WCU (inside always-free 25/25), TTL 30 days.
No Cognito: unguessable 24-char share IDs, receipt fields whitelisted. Share deletion needs the one-time delete token returned at creation; only its SHA-256 hash is stored, wrong or missing tokens get the same 404 as a missing share, and legacy shares without a token hash expire by TTL only. Deletion uses DynamoDB `DeleteItem` through CORS `DELETE` with the `x-delete-token` header.
and truncated server-side, 16 KB payload cap, CORS locked to
https://callreceipt.amplify.app. Reserved concurrency is set to 2
on the function (account Lambda concurrency limit is 1000), which limits
how many invocations run at once. it is not a cap on total request volume,
so it does not by itself bound cost. The live cache header is `Cache-Control: no-cache, s-maxage=0`. `template.yaml` defines a CloudWatch
alarm (`InvocationAlarm`) that fires when invocations exceed 1,000 in an
hour (Sum over a 3,600-second period, threshold 1000,
GreaterThanThreshold). The alarm's actions (ALARM and OK) publish to an
SNS topic (`AlertTopic`) with an email subscription to the `AlertEmail`
parameter (no default in the repo; pass it at deploy time; SNS email is free for the first
1,000 notifications/month). After deploying, confirm the SNS subscription
from the confirmation email, or no alerts will be delivered. The function
logs in JSON format at WARN level for both application and system logs
(`LoggingConfig`), which drops the per-invocation START/END/REPORT
platform logs, and its log group (`/aws/lambda/callreceipt-share`) has
1-day retention. together these bound CloudWatch Logs ingestion/storage
cost under abuse.

Cost guardrails: free-plan account (credits cover), Lambda always-free
1M req/mo, DynamoDB provisioned 5/5 always-free, no other resources.
Provisioned DynamoDB throughput throttles writes rather than scaling
(writes fail instead of adding capacity), and payload/field caps bound each
request; but Lambda invocation volume itself is not hard-capped (see the
concurrency note above), so cost protection rests on the always-free
allowances, the free-plan credits, and monitoring. Monitor Billing; the
existing zero-spend budget alert stays.

## Deploy (Codespaces, browser only)
Prereqs: AWS credentials for the free-plan account in the Codespace
(`aws configure` or `aws login`), region ap-southeast-2 (same as Amplify app).

```bash
cd backend
# Option A: SAM CLI
pip install aws-sam-cli   # or use preinstalled sam if present
sam build
sam deploy --guided --stack-name callreceipt-share --region ap-southeast-2 \
  --capabilities CAPABILITY_IAM --resolve-s3
# note ShareApiUrl output, e.g. https://xxxx.lambda-url.ap-southeast-2.on.aws/

# Option B: no SAM - zip + CloudFormation via AWS CLI is more steps; SAM preferred.
```

Then set endpoint in frontend: in index.html change
`const SHARE_API=''` to the ShareApiUrl (no trailing slash needed),
commit + push; Amplify redeploys. Verify:
```bash
curl -X POST "$SHARE_API/share" -H 'content-type: application/json' \
  -d '{"receipt":{"callDate":"2027-01-04","caseNumber":"MP-1","requests":[],"promises":[],"flags":["NO_DEADLINE"]}}'
curl "$SHARE_API/share/<shareId>"
curl -X DELETE "$SHARE_API/share/<shareId>" -H "x-delete-token: <deleteToken from create response>"
# seal chain (after deploying the P1 code update)
H=$(printf 'test-receipt' | sha256sum | cut -d' ' -f1)
curl -X POST "$SHARE_API/seal" -H 'content-type: application/json' \
  -d "{\"hash\":\"$H\",\"prev\":null,\"v\":1}"
curl "$SHARE_API/seal/$H"
curl -X POST "$SHARE_API/seal" -H 'content-type: application/json' \
  -d '{"hash":"bad","prev":null,"v":1}'   # expect 400
```
Rollback: `sam delete --stack-name callreceipt-share --region ap-southeast-2`
and set SHARE_API back to ''.

## Emergency throttle (abuse / credit drain)

If the invocation alarm fires or credits are draining: open the Lambda
console (ap-southeast-2) to the share function to Configuration to
Concurrency to set reserved concurrency to **0** (the console "Throttle"
action). This immediately stops all share-link creation/reads while the
Amplify site, demo, paste, and extraction keep working. To restore, set
reserved concurrency back to 2.
Equivalent CLI:
`aws lambda put-function-concurrency --function-name <ShareFunction> --reserved-concurrent-executions 0 --region ap-southeast-2`
(restore with `aws lambda delete-function-concurrency ...`).
