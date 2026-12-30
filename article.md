# CallReceipt: soon is not a deadline

Live app, no sign-in: https://callreceipt.amplify.app/
Code: https://github.com/exa0704-stack/callreceipt
Demo video: https://youtu.be/PdoDAQG6U2U

## The problem

I ordered jeans from a home-shopping channel. The app said delivered.
Nothing arrived. I called, and the agent promised to check and contact
me by the next day. No case number was given. Three days passed with
no contact. When I called again, the company blamed a delivery delay
and a failed handover between agents. All I received was an apology,
and I had no record of what had been promised, or when.

I have sat on the other side of that desk, answering customers. From
that side, a vague promise costs nothing. From the customer side, it
costs days. About 92,100 credit card complaints reached the US
Consumer Financial Protection Bureau in 2024 alone.

## The aha moment

Soon is not a deadline. And a phone call leaves no proof.

A note app does not fix this. Its timestamp comes from my own phone,
which I could change. The record must be written in seconds and
stamped by someone who is not me. That is what a cloud backend is for.

## What I built

CallReceipt turns a customer-service promise into a sealed record.
Your phone writes it down. AWS seals the time. If the company moves
the deadline, every change is sealed too.

When your AI assistant calls support, you record the promise by
answering three questions, one per screen: what they
will do, by when, and whether you got a case number. No recording, no
typing required. The receipt flags vague promises in plain language:
no date, conditional wording, a moved deadline, a refusal, or no case
number. Company presets cover 42 companies, 24 Korean and 18 US, with
numbers filled in for 36 of 42. Of those, 35 are confirmed on official
sources and 1, Coupang, is only partially confirmed. The other 6 fill
the name only, because no single official main number exists.

Then you tap **Seal with AWS**. The phone builds a canonical record,
adds a random nonce kept on the device, and hashes it with
SHA-256. Only the hash is sent. AWS stores the hash, the previous
seal id, and the server time, and returns a seal id. When the company
moves the deadline, you add the new call and seal again, linked to
the previous seal. The chain shows every move with its own server
time. Anyone with the exported receipt file can open the verify
screen, recompute the hash, and check it against the AWS seal.

Around that core: a follow-up timeline, calendar reminders that
follow company country holidays, on-device message parsing, and a
complaint draft for the right agency, CFPB, FCC, or FTC in the US and
the Financial Supervisory Service, telecom dispute committee, or 1372
center in Korea. The draft carries the seal chain summary.

## How I built it on Amplify

The app is one static HTML file of about 174 KB, hosted on AWS
Amplify, version 8.0 as of 2026-12-22. English is default, Korean one tap away. The backend is one Lambda
Function URL and one DynamoDB table in ap-southeast-2: seal stores a
hash and time for 400 days; an optional share link stores receipt
quotes and a case number for 30 days, deletable early by token hash.

I used the AWS Agent Toolkit Amplify skill and kept its genuine log.

280 automated checks pass with pinned clocks. CI runs on every push
and daily. A synthetic holdout scored 9/10 first, 10/10 after a fix;
the rerun is not a holdout result. Synthetic demos, 20
Korean and 6 English, are labeled synthetic and folded. A field check of 28 answered general policy chats
issued 0 case numbers; 1 refusal and 1 identity stop are not counted.
Those were web chats, not real calls, and account-free inquiries
getting no number is not evidence of a broken promise.

## Real use

| Record | What happened | Status |
|---|---|---|
| Home-shopping jeans, author | Delivered in app, never arrived. Callback promised, no case number, three silent days, then apology | Genuine, reconstructed from memory |
| Home-shopping refund, acquaintance | Refund promised by Tuesday, moved to next Monday | Genuine, reconstructed from memory |
| AI assistant calls, 2026-12-22 | KT: plan change prorated, once a month. Hanjin: pickup in about 3 days. GS SHOP: refund within 7 days after return arrives. T-Mobile: next cycle, reference 301784360 | Real calls by an AI assistant, not the author. Policy answers only, nothing resolved |
| Refused AI calls, 2026-12-22 | Shinhan, Hyundai, Samsung Card, and Chase refused an AI caller. FedEx gave IVR only | Real attempts, no promise received |
| Live seal test, 2026-12-22 | Seal created, looked up, bad hash rejected HTTP 400 | Measured live |

This does not prove usefulness at scale.

## What it costs to run

$0 billed. The account is on the AWS free plan with $180 of credit and
$0 used as of 2026-12-22. Amplify hosts the static file. The Lambda
and the DynamoDB table provisioned at 5/5 sit inside the free range.
An SNS alarm fires at 1,000 Lambda invocations per hour. If it ever
fires for real, reserved concurrency 0 stops sealing and sharing
while the static app stays up. A bill of $0 is not the same as safe:
if credit ran out, hosting could stop, so the alarm matters more
than the invoice.

## A tip for builders

Seal hashes, not content. A hash with a device-held nonce gives you
the one fact you need, that this record existed before this time, and
stores nothing worth stealing.

## Lessons learned and limits

- A seal proves a hash existed before a time. It does not prove who
  wrote the receipt, that a call happened, or that the words are
  true. A receipt invented later can still be sealed. Sealing right
  after the call is what gives the record weight, and the app says so.
- The previous-seal link is claimed by the client. The server does
  not verify that a chain is honest.
- Real use is small, partly reconstructed, and the 2026-12-22 calls were placed by an AI assistant, not the author. No usability test with
  strangers has been run yet.
- Experimental on-device AI lives in a folded Labs menu. In the
  tested Chrome the Prompt API was unavailable and the app hid the AI
  button. That fallback is tested. Model quality is unmeasured and
  not claimed. Rules decide every receipt either way.
- Dictation uses the browser speech service, which may send audio to
  its provider. The app warns first. There is no recording upload.
- Apple Calendar may create a duplicate instead of updating an event,
  and update and cancel behavior on a real iPhone is unconfirmed.
- The Coupang number is partially confirmed, Korean 2028 holidays are
  provisional,.
- Every number in this article comes from one facts file in the
  repository, checked by tests, after documents once disagreed.

This is not legal advice. A receipt is a record you wrote yourself.
CallReceipt makes its timing hard to dispute, and that is enough to
change the next phone call.
