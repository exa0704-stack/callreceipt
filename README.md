# CallReceipt: every promise, on the record

[![tests](https://github.com/exa0704-stack/callreceipt/actions/workflows/test.yml/badge.svg)](https://github.com/exa0704-stack/callreceipt/actions/workflows/test.yml)

You asked by Wednesday. They promised "soon." A week later, nobody can prove
what was said. **CallReceipt** turns a customer-service call into a receipt:
what you asked for, what the agent promised, the exact dates, the case
number, and every mismatch flagged in plain language.

Built for the **AWS Amplify Your Ideas** hackathon
(`#daily-life-enhancement`).

- **Live demo:** https://callreceipt.amplify.app/
- **Article:** https://builder.aws.com/content/3NQObwhB7sOMBQc0iuQxl4Sx4Pl/callreceipt-well-process-it-soon-is-not-a-deadline
- **Demo video:** https://youtu.be/Yq90u91k-yY (shows the current screen)

## What it does

- **Three questions.** One question per screen. Answer what they will do, by
  when, and whether you got a case number. Optional company preset chips
  cover 24 Korean and 18 US companies, including the Korean telecom
  carriers SKT, KT, and LG U+. Numbers are filled in for 36 of the 42 presets: 35 confirmed on
  official company sites, and 1 (Coupang) only partially confirmed. The other 6
  (Citi, AT&T, Verizon, Amazon, Xfinity, and Naver Pay) fill the name
  only, because no single official main number could be confirmed.
  No transcript and no typing
  needed. You can also type the one sentence the agent promised.
- **Paste a text/KakaoTalk message**. Customer-service SMS/alimtalk is parsed on-device, compared with the call promise, masked before storage/sharing, and links in the message are never opened.
- **My receipts**. Saved only on this device with D-day/Open/Overdue/Resolved and delete.
- **Demo calls**. 20 built-in synthetic Korean call-center scenarios
  (refund, transfer error, card statement, payment block × 5 patterns:
  clean promise, vague/no-date, conditional, refused, promise changed).
  These scenarios were written by the author for this project; they are not
  recordings or transcripts of real calls. Works fully offline, receipt in
  one click.
- **Paste a transcript**. Korean transcript in, receipt out.
- **Dictate**. browser built-in speech recognition (ko-KR) where available,
  with a clear fallback message where it is not. ⚠ Dictation uses your
  browser's speech service, which may send audio to its provider; the app
  warns about this on screen. Demo and paste modes upload nothing.
- **The receipt**. requested deadline vs. promised deadline side by side,
  with the verbatim quotes as evidence, case number, and mismatch flags:
  `NO_DEADLINE`, `CONDITIONAL`, `PROMISE_CHANGED`, `DEADLINE_MISMATCH`,
  `REFUSED`, `NO_CASE_NUMBER`. An English translation toggle renders the
  receipt summary in English.
- **Add a follow-up call**. When they miss the date and you call again,
  add the date and the one sentence they promised
  this time, and the receipt becomes a timeline (Call 1, Call 2, ...). A date
  that moves between calls is flagged `PROMISE_CHANGED`, and the follow-up
  script quotes each call by date. Older shared receipts (created before
  follow-up calls existed) still open, and can gain a follow-up call too.
- **Shareable receipt link**. Press **Share receipt** and only the receipt
  itself (requested/promised dates, flags, the case number, and the
  quoted lines) is stored on the server behind an unguessable link you
  can send to the company or anyone helping you. The quotes and case
  number stay stored for 30 days, then the link expires and the receipt
  is deleted. Audio and the full transcript are never sent. No account is needed to create
  or open one, and nothing is shared until you press the button.
- **Follow-up script**. A ready-to-read script in the screen language
  (English by default, Korean one tap away) for the call you make when
  they miss the date, quoting their own words back.
- **Complaint draft**. When the promise is not kept, **More, then Draft a
  complaint** turns the receipt into a ready-to-copy complaint: company,
  call date, the agent's quoted words, every promised date including
  postponements, and the case number, or an explicit note that none was
  given. The addressee follows the company type: Korean finance goes to
  the Financial Supervisory Service, Korean telecom to the telecom
  dispute committee, other Korean companies to the 1372 consumer
  counseling center; US finance to the CFPB, US telecom to the FCC, and
  US shopping or other companies to the FTC or a state attorney general.
  When the company is unknown, the request type decides: transfer,
  payment-history, charge-dispute, and block cases go to the finance
  agency, while refund and callback cases go to the general consumer
  agency. If part of the request was refused, the draft says so and
  quotes the refusal.
  The button only appears once the date has passed, no date was given, or
  part of the request was refused. It is a rule template generated on this
  device; nothing is sent anywhere, and the user reviews and submits it
  themselves.
- **Calendar reminder**. `.ics` download (sends nothing anywhere) or an
  **Add to Google Calendar** link (the promise sentence goes to Google if
  you save the event. the app says so on screen). Both ping you the
  morning after the promised date. If no date was promised, the reminder
  is set 3 business days later to ask for the date again. The calendar
  file keeps a stable event ID and raises its sequence when the date
  changes, so it is a standards-compliant update file, and marking a
  receipt done raises the sequence again and produces a
  standards-compliant cancellation file (`METHOD:CANCEL` with
  `STATUS:CANCELLED`). Honest limit: some calendar apps, Apple
  Calendar included, may create a duplicate event instead of updating
  or removing the old one, and update/cancel after postponement or
  completion on a real iPhone is still unconfirmed (opening the .ics
  file on an iPhone was confirmed on 2026-12-20). The app says to check
  the calendar and delete the old event yourself; a Google Calendar
  event added through the link must also be deleted manually, and the
  app hides the Google link once resolved. The cancelled event itself
  carries only a short user instruction (delete the old event if it is
  still there); the unconfirmed iPhone behaviour is disclosed here and
  in the article, not inside the calendar event. Long lines in the file are
  folded at 75 octets (RFC 5545), UTF-8 safe.
- **Next step**. If the receipt is missing a case number or a date,
  the app tells you exactly what to ask for next, in the screen
  language (English by default, Korean one tap away).

## Preset number sources

Preset numbers were checked against each company's official site or official
document on 2026-12-19. Source domains recorded for the 30 numbers filled in
that pass: bankofamerica.com, wellsfargo.com, americanexpress.com,
discover.com, help.venmo.com, paypal.com, support.apple.com, t-mobile.com,
usbank.com, pnc.com, td.com, shinhancard.com, samsungcard.com,
hyundaicard.com, kbcard.com, lottecard.co.kr, wooricard.com, hanacard.co.kr,
bccard.com, nonghyup.com, kbstar.com, shinhan.com, wooribank.com,
kebhana.com, ibk.co.kr, kakaobank.com, tossbank.com, kakaopay.com, and
coupang.com. Later official checks added chase.com, capitalone.com,
and toss.im. The Korean telecom numbers (SKT 080-011-6000, KT
080-000-1618, LG U+ 080-019-7000, each with 114 from that carrier's
phone and separate home/internet guidance in the app) were checked
against tworld.co.kr, kt.com, and lguplus.com on 2026-12-20. The Bank of America number shown in the app is for deposit
accounts; the app notes the separate credit card number, 800-421-2110.
The Chase number shown is for personal banking; the app notes the
separate credit card number, 1-800-432-3117.

Honest status: 35 of the 36 filled numbers are confirmed against
official sources. An outside recheck on 2026-12-20 confirmed Chase,
Capital One, Amex, Venmo, Apple, and Toss in that pass. Shinhan Bank
(신한은행) previously showed 1577-8000, which no official source
backed; it was changed on 2026-12-20 to 1599-8000, the number in the
Bank of Korea's official table. Coupang (쿠팡) is the only filled
number still without a full official confirmation: it is only
partially confirmed, since 1577-7011 appears as the developer contact
in Coupang Corp.'s official seller app listing, but the consumer
support page itself was not checked; the app shows that caveat next to
the number and tells the user to check it in the app.

## Languages and screens (v5)

The home screen asks one question at a time. Three questions make the first
receipt. One screen shows one language. Korean and English each come
from their own dictionary, including the title, placeholders, receipt
card, and footer. The old mixed-language screen was deleted from the
page, not hidden. Text a user pasted, and the Korean example calls,
keep their original wording with an original-text label. On the English
screen the example calls also show an English translation. English by
default, Korean one tap away. The page opens in English unless the
address says `?lang=ko` or the user has tapped the language switch at
the top before, in which case that choice is kept on the device. The
browser language is not used to pick the screen language. Korean text analysis is fully supported. English text analysis
is basic. It covers common dates, case numbers, and promise wording in
pasted messages. The footer shows the build version and date, and
`customHttp.yml` asks the host not to cache `index.html`. Honest status:
that file is committed, but Amplify Gen 3 did not apply it, and the live
site was observed serving `Cache-Control: public, max-age=3,
  s-maxage=31536000, stale-while-revalidate=31536000`, so browsers
  recheck after 3 seconds but the CDN may serve a stale copy for up
  to a year while revalidating. A console
custom-header setting may exist as another route, but that path has not
been verified here, so no claim is made that it is impossible or free.
The footer build version is the reliable way to check which version a
phone loaded.

## How it works

A deterministic, dependency-free extraction engine (Korean deadline parsing:
absolute dates, weekdays, business days with Korean holidays or US federal holidays following the preset company's country when one was picked, and the text or screen language otherwise; holiday data runs through 2028, with 2028 Korean dates from Korea Astronomy and Space Science Institute provisional calendar data, not yet the official Wollyeok-yohang, ranges, native
numerals; case-number normalization from spoken digits) runs **entirely
on-device** in one static `index.html` (~167 KB including English demo translations). The transcript is parsed in the
browser, and audio is never sent to or stored on CallReceipt's backend.
The one exception to "nothing leaves the device" is dictation, above:
your browser's speech service may send audio to its own provider.

Apart from optional on-device model downloads described below, the only network call the page itself makes is the optional share action. No server AI is used, and no paid AI API is called.
A single AWS Lambda function behind a Lambda Function URL (no API Gateway)
whitelists and truncates the receipt fields, caps payloads at 16 KB, and
stores the receipt in Amazon DynamoDB (provisioned 5 RCU / 5 WCU) under a
random 24-character ID with a 30-day TTL, after which it is deleted
automatically. CORS is locked to the app's own origin. There is no
account system: possession of the unguessable link is the permission.
Backend infrastructure as code and deploy/rollback steps:
[`backend/`](backend/).

On the 20-scenario evaluation set the engine reproduces the gold flags and
case numbers **20/20** through the actual UI, and the engine test suite
passes **242/242**, including v3, v4, v5, and v6 screen, language separation, English message, style, and on-device AI gate tests (see Tests below).

Honest holdout result (2026-12-20): 10 new synthetic dialogues
(refund, callback, delivery, card block, transfer proof, charge dispute;
[`tests/holdout.json`](tests/holdout.json)) were written with gold flags
before the engine was run on them, and the engine was not tuned to
  them before that first run. First run: flags **10/10**, case numbers **9/10**, exact
(flags and case number together) **9/10**. The one miss was an English
"Your case number is CD-9988" sentence, where the extractor returned the
word "number" instead of the case number. That generic bug was fixed
afterwards (v7.2): rerunning the same set now gives flags **10/10**,
case numbers **10/10**, exact **10/10**, but that rerun is no longer a
holdout result, so the honest first-run number stays 9/10 exact. These are synthetic dialogues,
not real calls, so this measures the rule engine on made-up text only.

## On-device AI (v6)

AI only suggests. Rules decide. Every AI answer must point at a numbered
sentence from the original text, and the rule engine recomputes the date,
business days, flags, and case number from that sentence before anything
can join a receipt. An invented index, an unknown topic, an extra date
field, broken JSON, or a timeout leaves the rule-based receipt unchanged.
Suggestions that pass the gate are labelled as AI suggestions and join
only after the user taps confirm.

- **Translation and language detection (AI-1).** Where Chrome provides
  the built-in Translator and Language Detector APIs (desktop Chrome),
  original quotes and the follow-up script can be translated on this
  device, and pasted text language is detected. The buttons appear
  only after `availability()` says the model can be used on this
  device. Where the APIs are absent, for example on phones and in
  Safari, or the model is unavailable on the device, those buttons do
  not appear at all. Checking availability downloads nothing.
- **Promise sentence search (AI-2).** Where Chrome provides the Prompt
  API with Gemini Nano, a weak rule result (no promise, no date, an
  "other" topic, or a long conversation) offers a search-again button,
  again only when `availability()` says the model can be used here,
  directly in Korean or through on-device translation. The sentence
  language is detected first: English sentences go straight to the
  model and are never run through a Korean-to-English translator. The model sees
  numbered sentences and replies with sentence numbers as JSON. If
  Korean input is unavailable, sentences are translated on this device
  first and the model still answers by number, so quotes stay in the
  original Korean. The model downloads only after the user taps.
- **Recording transcription (AI-3, experimental).** A recording file can
  be transcribed with Whisper (onnx-community/whisper-base) through
  Transformers.js in a Web Worker. Long recordings are transcribed in
  30 second chunks with a 5 second stride, so calls longer than
  30 seconds are not cut off. Recognition follows the screen language:
  English on the English screen, Korean on the Korean screen. WebGPU
  uses fp16 and WASM uses q8, and a WebGPU failure retries on WASM.
  The model files download once from Hugging Face and are about
  77 MB on the q8 path and about 146 MB on the fp16 path (encoder plus
  decoder, from the Hugging Face file listing, plus the runtime), so
  roughly 77-146 MB depending on the device; the app states this
  before you start. The
  audio is decoded and transcribed on this device and is never uploaded.
  The transcript is shown as editable text first, with a warning to
  check dates and numbers, and failure falls back to typing or the
  three questions.

Support depends on the browser and device. Without any of these models,
the three-question, paste, demo, and rule extraction flows work exactly as
before, at $0. Model files are not hosted on Amplify, so model downloads
do not consume hosting credits.

Measured status (2026-12-15): Whisper transcribed a synthetic Korean
sample on this device with one error, 한불 where the sample said 환불.
The Translator and Prompt APIs were unavailable in the tested browser,
and the rule fallback produced the receipt as before. Translator and
Prompt behaviour and accuracy on real calls remain unmeasured, so no
accuracy or speed claim is made for them. The Whisper download size
above is from the model file listing, not a measured download.

## Run it

Open `index.html` in any browser, or serve the folder with any static
server. No build step. (Share links require the deployed backend; the
demo, paste, and extraction features work without it.)

## Tests

The evaluation and engine tests live in [`tests/`](tests/) and are
reproducible locally:

```bash
cd tests && npm ci && npm test
```

Expected results: the 20-scenario evaluation set reproduces the gold flags
and case numbers **20/20** through the actual UI (jsdom), and the full
test suite passes **242/242** in total. Every DOM test pins the clock
(2026-12-15), so relative dates such as "next Tuesday" give the same
result on any run date, and GitHub Actions also runs the suite daily
on a schedule to catch date-dependent regressions early.

## Deploy with Amplify

Connect this repository in the Amplify console (Host web app to GitHub).
The frontend is one static page with no framework build. In the Amplify
Gen 3 console, leave the install command empty, set the build command to
`mkdir -p dist; cp index.html dist/; cp customHttp.yml dist/ || true`,
and set the output directory to `dist`. Only `index.html` and
`customHttp.yml` are copied into `dist`, so tests, backend code, and
docs are not published on the live site. The `amplify.yml` in this repo
records the same artifact limits, but the Gen 3 console ignored those
artifact settings, so the console build command above is what actually
limits the published files. A no-op build command with the repository
root as the output directory would publish the whole repository,
including tests and backend code. Every push redeploys the live site at
https://callreceipt.amplify.app/ . The optional share-link backend is
deployed separately from [`backend/`](backend/).

**Running cost: $0 billed so far.** Static hosting on Amplify's free tier;
extraction on-device; the share backend uses only always-free allowances
(Lambda: 1M requests/month always-free; DynamoDB provisioned 5/5,
always-free up to 25/25, with 30-day TTL). The account runs on AWS's free
plan with $180 in credits, and no paid APIs are used. Honest caveat: the
account's Lambda concurrency limit of 10 limits how many invocations run
at once. It is **not** a cap on total request volume, and the CloudWatch
invocation alarm (see [`backend/`](backend/)) emails via SNS at 1,000 invocations/hour. Cost therefore rests on the
always-free allowances, the free-plan credits, and monitoring, not on a
hard volume cap.

## AWS Agent Toolkit. Amplify skill

On 2026-12-14 (KST; December 13 UTC) I installed the AWS Amplify skill
from the AWS Agent Toolkit and used it on this project. Because the local
network blocked the install, I worked in GitHub Codespaces, browser only:
installed AWS CLI and Kiro CLI, then ran
`aws agent-toolkit add-skill --skill-name aws-amplify --agent kiro`, which
reported "Installed aws-amplify (v3) to Kiro", and confirmed it with
`aws agent-toolkit list-installed-skills`. I then used Kiro with the skill
loaded to review this repository's Amplify deployment setup, verifying
the static frontend design and checking the no-build settings for Amplify
hosting, and to write the "Deploy with Amplify" section above. The full
log, commands, and outputs are in
[`docs/agent-toolkit-log.md`](docs/agent-toolkit-log.md) (commit `e3cec3b`).
Note: that log predates the share-link backend described above, which was
added afterwards.

## License

MIT. See [LICENSE](LICENSE).
