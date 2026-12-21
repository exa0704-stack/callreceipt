# CallReceipt: soon is not a deadline

[![tests](https://github.com/exa0704-stack/callreceipt/actions/workflows/test.yml/badge.svg)](https://github.com/exa0704-stack/callreceipt/actions/workflows/test.yml)

Exa ordered jeans. The app said delivered. Nothing arrived. The call
center promised a callback tomorrow, then said nothing for three days.
When Exa called again, the only record of that promise was memory.

**CallReceipt turns a customer-service promise into a sealed record.
Your phone writes it down. AWS seals the time. If the company moves the
deadline, every change is sealed too.**

- Live app, no sign-in: https://callreceipt.amplify.app/
- Article: https://builder.aws.com/content/3NQObwhB7sOMBQc0iuQxl4Sx4Pl/callreceipt-well-process-it-soon-is-not-a-deadline
- Demo video: https://youtu.be/Yq90u91k-yY (older screen, seal scene pending)

AWS Amplify Your Ideas hackathon, Daily Life Enhancement. Version 8.0,
2026-12-22, one static file of about 167 KB.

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
be changed. That is the one job AWS does here.

```
Your phone                          AWS (ap-southeast-2)
+-----------------------------+     +------------------------------+
| receipt + random nonce      |     | Lambda Function URL          |
| SHA-256 hash on device      |     | stores hash, prev, time only |
| words never leave the phone |     | DynamoDB, 400-day TTL        |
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
  the seal chain summary. You review and submit it yourself.
- **Share link.** Optional. Only the receipt quotes and case number
  are stored, for 30 days, behind an unguessable link.
- **Labs.** Experimental on-device AI, folded away. Rules decide every
  receipt; AI output must pass an evidence check first.

## Real use, stated plainly

| Record | What happened | Status |
|---|---|---|
| Home-shopping jeans, author | App said delivered, nothing arrived. Callback promised by the next day, no case number. Three days later the company blamed delivery delay and a handover failure, and only apologized | Genuine case, reconstructed from memory, re-entered 2026-12-15 |
| Home-shopping refund, acquaintance | Wrong size, refund promised by the next Tuesday, then moved to the following Monday with a card-company excuse | Genuine case, reconstructed from memory, re-entered 2026-12-15 |
| Live seal test, 2026-12-22 | Seal created, looked up, and a bad hash rejected with HTTP 400 against the deployed Lambda | Measured on the live backend |

That is the whole record today, and it is small. About 92,100 credit
card complaints reached the CFPB in 2024, so the problem is not.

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

248 automated checks pass, with clocks pinned so results do not depend
on the run date. CI runs on every push and once a day. A synthetic
holdout set scored 9/10 exact on its first run and 10/10 after a fix;
the rerun is not a holdout result, and neither number is real-call
accuracy.

Deploy: Amplify builds `dist` from `index.html`; `backend/` holds the
dependency-free Lambda handler and SAM template. The AWS Agent Toolkit
Amplify skill was used in this build; see `docs/agent-toolkit-log.md`.

## Limits and what we learned

- A seal proves a hash existed before a time. Nothing more. A receipt
  invented after a call can still be sealed; sealing right after the
  call is what gives the record weight.
- The previous-seal link is claimed by the client. The server does not
  verify that a chain is honest.
- Real use is two reconstructed cases and one live seal test. No
  usability test with strangers has been run yet.
- The demo video shows an older screen without the seal scene.
- On-device AI is unmeasured on a real model. In tested Chrome the
  Prompt API was unavailable and the app hid the AI button. The
  fallback is tested; model quality is not claimed.
- Dictation uses the browser speech service, which may send audio to
  its provider. The app warns first. No recording upload exists.
- Apple Calendar may duplicate events instead of updating them, and
  real iPhone update and cancel behavior is unconfirmed.
- The live cache header can briefly serve an older copy while
  revalidating.
- No reserved concurrency cap is set (account Lambda limit is 10).
  Seal spam would hurt availability before it could create a bill.
- Coupang is partially confirmed, Korean 2028 holidays are provisional,
  and the footer commit label is a local placeholder.
- This is not legal advice, and a receipt is a record you wrote
  yourself. Sealing makes the timing hard to dispute, not the content.

Numbers in this file come from `docs/facts.md`. MIT license.
