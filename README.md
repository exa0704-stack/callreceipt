# CallReceipt: soon is not a deadline

[![tests](https://github.com/exa0704-stack/callreceipt/actions/workflows/test.yml/badge.svg)](https://github.com/exa0704-stack/callreceipt/actions/workflows/test.yml)

Exa ordered jeans. The app said delivered. Nothing arrived. The call
center promised a callback tomorrow, then said nothing for three days.
Only memory remained.

**CallReceipt turns a customer-service promise into a sealed record.
Your phone writes it down. AWS seals the time. If the company moves the
deadline, every change is sealed too.**

- Live app, no sign-in: https://callreceipt.amplify.app/
- Article: https://builder.aws.com/content/3NQObwhB7sOMBQc0iuQxl4Sx4Pl/callreceipt-well-process-it-soon-is-not-a-deadline
- Demo video: https://youtu.be/PdoDAQG6U2U

AWS Amplify Your Ideas hackathon, Daily Life Enhancement. Version 8.0,
2026-12-22, one static file of about 172 KB.

## Try it in two minutes

1. Open the live app. English is the default, Korean is one tap away.
2. Tap a company chip, or skip it. Answer three questions: what they
   will do, by when, and whether you got a case number.
3. Read the receipt. Vague promises are flagged in plain language:
   no date, conditional wording, a moved deadline, a refusal, or no
   case number.
4. Tap **Seal with AWS**. The phone hashes the receipt and sends only
   the hash. AWS returns a seal id and the server time.
5. Export the receipt, then use **Verify a seal** to check it against
   the AWS seal.

No account, no recording, no typing required. Synthetic demos are
built in: 20 Korean scenarios and 6 English examples, all labeled
synthetic.

## How the seal works

A browser cannot prove when a record was written; the device clock can
be changed. AWS does that job.

```
Your phone                          AWS (ap-southeast-2)
+-----------------------------+     +------------------------------+
| receipt + random nonce      |     | Lambda Function URL          |
| SHA-256 hash on device      |     | stores hash, prev, time only |
| sealing sends hash and time |     | DynamoDB, 400-day TTL        |
+-----------------------------+     +------------------------------+
```

- The hash input includes a random 128-bit nonce kept on the device,
  so a stored hash cannot be guessed back to a predictable receipt.
- When a deadline moves, the new receipt is sealed again with the
  previous seal id attached. The chain shows each move with its own
  server time.
- The server stores the hash, the previous seal id, and the time.
  Nothing else. No receipt text, no name, no IP address in the record.
- A seal proves one thing: this exact record existed before the
  sealed time. It does not prove who wrote it, that a call happened,
  or that the words are true. The app says this on screen.

## What else it does

- **Company presets.** 42 companies, 24 Korean and 18 US. Numbers are
  filled in for 36 of 42: 35 confirmed on official sources, 1
  partially confirmed (Coupang), and 6 name only where no single
  official main number exists.
- **Paste a message.** Texts are parsed and masked on the device and
  compared with the call promise. Links are never opened.
- **Follow-up timeline and calendar.** Each new call joins the timeline,
  moved dates are flagged, and an .ics reminder follows the company
  country holidays.
- **Complaint draft.** When a promise breaks, the receipt becomes a
  ready-to-copy complaint for the right agency: CFPB, FCC, or FTC in
  the US; the Financial Supervisory Service, the telecom dispute
  committee, or the 1372 consumer center in Korea. The draft includes
  the seal chain summary. - **Share link.** Optional. Only the receipt quotes and case number
  are stored, for 30 days, behind an unguessable link. Creators can delete shares early with a one-time token; only its hash is stored.
- **Labs.** Experimental on-device AI, folded away. Rules decide every
  receipt; AI output must pass an evidence check first.

## Real use, stated plainly

| Record | What happened | Status |
|---|---|---|
| Home-shopping jeans, author | Delivered in app, never arrived. Callback promised, no case number, three silent days, then apology | Genuine, reconstructed from memory |
| Home-shopping refund, acquaintance | Refund promised by Tuesday, moved to next Monday | Genuine, reconstructed from memory |
| AI assistant calls, 2026-12-22 | KT: plan change prorated, once a month. Hanjin: pickup in about 3 days. GS SHOP: refund within 7 days after return arrives. T-Mobile: next cycle, reference 301784360 | Real calls by an AI assistant, not the author. Policy answers only, nothing resolved |
| Refused AI calls, 2026-12-22 | Shinhan, Hyundai, Samsung Card, and Chase refused an AI caller. FedEx gave IVR only | Real attempts, no promise received |
| Live seal test, 2026-12-22 | Seal created, looked up, bad hash rejected HTTP 400 | Measured live |
| Five field cases, 2026-12-23/24 (F2, F3, F9, F10, F13) | One live advisor reached (F9); two bot-only, one refusal, one identity check required; sealed evidence for F3, F9, F13 in [docs/field-evidence](docs/field-evidence), details in [docs/field-log.md](docs/field-log.md) | AI assistant policy calls, sealed records |

About 92,100 credit card complaints reached the CFPB in 2024.

## What it costs to run

$0 billed. The account is on the AWS free plan with $180 of credit and
$0 used as of 2026-12-22. Hosting is Amplify. The backend is one Lambda
Function URL and one DynamoDB table provisioned at 5/5, inside the
free range. An SNS alarm fires at 1,000 Lambda invocations per hour,
and the emergency stop is reserved concurrency 0, which blocks sealing
and sharing while the static app stays up.

## Run, test, deploy

The app is one file. Open `index.html` in a browser, or serve the
folder with any static host.

```
cd tests && npm ci && npm test
```

277 automated checks pass, with clocks pinned so results do not depend
on the run date. CI runs on every push and once a day. A synthetic
holdout set scored 9/10 exact on its first run and 10/10 after a fix;
the rerun is not a holdout result, and neither number is real-call
accuracy.

Deploy: Amplify serves root `index.html`, stamping commit from `AWS_COMMIT_ID`; `backend/` holds the
dependency-free Lambda handler and SAM template. The AWS Agent Toolkit
Amplify skill was used in this build; see `docs/agent-toolkit-log.md`.

## Limits and what we learned

- A seal proves a hash existed before a time. Nothing more. A receipt
  invented after a call can still be sealed; sealing right after the
  call is what gives the record weight.
- The previous-seal link is claimed by the client. The server does not
  verify that a chain is honest.
- Real use is two reconstructed cases, AI assistant policy calls, and one live seal test. No
  usability test with strangers has been run yet.
- On-device AI is unmeasured on a real model. In tested Chrome the
  Prompt API was unavailable and the app hid the AI button. The
  fallback is tested; model quality is not claimed.
- Dictation uses the browser speech service, which may send audio to
  its provider. The app warns first. No recording upload exists.
- Apple Calendar may duplicate events instead of updating them, and
  real iPhone update and cancel behavior is unconfirmed.
- Live cache header: `Cache-Control: no-cache, s-maxage=0`; browsers revalidate before serving a copy.

- Reserved concurrency is 2 (account limit 1,000). Share deletion uses DynamoDB `DeleteItem` via CORS `DELETE` and `x-delete-token`.
- Coupang is partially confirmed, Korean 2028 holidays are provisional.
- This is not legal advice, and a receipt is a record you wrote
  yourself. Sealing makes the timing hard to dispute, not the content.

Numbers in this file come from `docs/facts.md`. MIT license.
