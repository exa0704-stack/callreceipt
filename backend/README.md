# CallReceipt share-link backend

Architecture: Browser -> Lambda Function URL (no API Gateway) -> DynamoDB
provisioned 5 RCU / 5 WCU (inside always-free 25/25), TTL 30 days.
No Cognito: share-only, unguessable 24-char IDs, receipt fields whitelisted
and truncated server-side, 16 KB payload cap, CORS locked to
https://callreceipt.amplify.app, Lambda reserved concurrency 5 (abuse/cost
cap), CloudWatch alarm at 30k invocations/day.

Cost guardrails: free-plan account (credits cover), Lambda always-free
1M req/mo, DynamoDB provisioned 5/5 always-free, no other resources.
Worst-case abuse is throttled by reserved concurrency + provisioned
throughput (writes fail rather than scale). Monitor Billing; existing
zero-spend budget alert stays.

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
```
Rollback: `sam delete --stack-name callreceipt-share --region ap-southeast-2`
and set SHARE_API back to ''.
