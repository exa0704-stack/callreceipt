# CallReceipt — every promise, on the record

You asked by Wednesday. They promised "soon." A week later, nobody can prove
what was said. **CallReceipt** turns a customer-service call into a receipt:
what you asked for, what the agent promised, the exact dates, the case
number — and every mismatch flagged in plain language.

Built for the **AWS Amplify Your Ideas** hackathon
(`#daily-life-enhancement`).

## What it does

- **Demo calls** — 20 built-in synthetic Korean call-center scenarios
  (refund, transfer error, card statement, payment block × 5 patterns:
  clean promise, vague/no-date, conditional, refused, promise changed).
  Works fully offline, receipt in one click.
- **Paste a transcript** — Korean transcript in, receipt out.
- **Dictate** — browser built-in speech recognition (ko-KR) where available,
  with a clear fallback message where it is not.
- **The receipt** — requested deadline vs. promised deadline side by side,
  with the verbatim quotes as evidence, case number, and mismatch flags:
  `NO_DEADLINE`, `CONDITIONAL`, `PROMISE_CHANGED`, `DEADLINE_MISMATCH`,
  `REFUSED`, `NO_CASE_NUMBER`.
- **Follow-up script** — a ready-to-read Korean script for the call you make
  when they miss the date, quoting their own words back.
- **Calendar reminder** — `.ics` download that pings you the morning after
  the promised date.

## How it works

A deterministic, dependency-free extraction engine (Korean deadline parsing:
absolute dates, weekdays, business days with holidays, ranges, native
numerals; case-number normalization from spoken digits) runs **entirely
on-device**. No AI API, no server, no database, no account, no audio upload.
The whole app is one static `index.html` (~37 KB) with zero external
requests — verified: no `fetch`, no XHR, no external URLs.

On the 20-scenario evaluation set the engine reproduces the gold flags and
case numbers **20/20** through the actual UI (jsdom test), and the original
engine test suite passes 23/23.

## Run it

Open `index.html` in any browser, or serve the folder with any static
server. No build step.

## Deploying on AWS Amplify

Connect this repository in the Amplify console (Host web app → GitHub).
No build is required: leave the install step empty, set the build command
to `true`, output directory `.` (the `amplify.yml` in this repo records the
same no-build intent). One static page on the free tier — **running cost
$0 by design**: no backend, no database, no paid service in the stack.

## AWS Agent Toolkit — Amplify skill

[FILL AFTER REAL SKILL USE: describe installing the AWS Amplify skill from
the AWS Agent Toolkit and how it was used to build/deploy this app, with
dates and evidence links. This section must not be published before that
real use happens.]

## License

MIT — see [LICENSE](LICENSE).
