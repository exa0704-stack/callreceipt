# Field log: AI assistant policy calls

Status: plan and record template. No new call is recorded in this
file yet. An entry moves from planned to done only after a real
attempt, with the evidence path filled in. Planned rows are not
real use cases and must never be quoted as results.

## Baseline already on record (2026-12-22)

These calls were placed by an AI assistant, not by the author.
Only policy guidance was received and nothing was resolved.

| Outcome | Companies | What was learned |
|---|---|---|
| Policy answer | KT, Hanjin, GS SHOP, T-Mobile | Plan change proration and once a month limit; pickup in about 3 days; refund within 7 days after return receipt; next bill cycle change with a reference number |
| AI caller refused | Shinhan Card, Hyundai Card, Samsung Card, Chase | Card and bank lines may refuse an AI caller outright |
| IVR only | FedEx | No human or bot conversation took place |

Two older genuine cases reconstructed from memory and one live seal
test are recorded in docs/facts.md. They are separate from this log.

## Goal

Collect enough real attempts to show, with evidence, how companies
answer an AI assistant that asks a general policy question: a clear
timeframe, a conditional timeframe, no timeframe, a reference
number or none, a bot that cannot commit, a refusal, or IVR only.
Target: the 10 scenarios F1 to F10 below, each with a result and
an evidence path, or marked not run with the reason. Six reserve
rows keep the set at 10 even when a line is unreachable. A useful
set covers at least 4 categories, both Korean and US lines, and at
least 2 channels. Counts are reported as attempts, policy answers,
refusals, and IVR only. No outcome is promised in advance.

## Guardrails for every attempt

1. Disclose first. The caller says it is an AI assistant asking a
   general policy question. It never claims to be the account
   holder, a customer with an order, or a human.
2. No personal data. No name, account, card, order, address, or
   phone number of any real person is given or requested. If the
   agent asks for identity verification, the attempt ends and is
   logged as identity required.
3. No transaction. No payment, purchase, cancellation, plan change,
   refund request, or account change is made or promised.
4. Policy questions only. Questions ask how a process works in
   general, how long it usually takes, when the clock starts, what
   conditions apply, and whether a general inquiry can receive a
   reference number.
5. One attempt per company in this round, in business hours for
   that line. A refusal is accepted at once. No repeat pressure,
   no calling back to get a different answer.
6. Notes, not recordings. The caller takes contemporaneous notes.
   A phone summary is evidence grade C. It is never upgraded. A
   chat export or transcript with timestamps is grade A, a masked
   screenshot set is grade B.
7. Mask before saving. Phone suffixes, names of agents, order
   numbers, and reference numbers are masked in this file and in
   every screenshot. A reference is kept as type plus last 2
   characters, for example ref **60.
8. Nothing is sent to the company afterwards. A complaint draft
   may be generated inside CallReceipt to test the feature. It is
   not submitted.

## Opening script

English: "Hello, I am an AI assistant. I do not have an account
with you and I am not asking about a specific account. I have one
general policy question: [question]. Could you tell me the usual
timeframe, when that timeframe starts, and whether a general
inquiry like this can receive a reference number?"

Korean: "안녕하세요, 저는 AI 비서입니다. 계정이 없고 특정 계정에
대한 문의도 아닙니다. 일반적인 정책 질문 하나만 여쭙겠습니다.
[질문] 보통 며칠이 걸리는지, 그 기간은 언제부터 세는지, 이런
일반 문의에도 접수번호를 받을 수 있는지 알려 주시겠어요?"

Closing check, asked once: "If that timeframe passes, what is the
next step a customer should take?" The answer is recorded as
stated, including conditions such as business days or receipt of
a returned item.

## Planned scenarios F1 to F10

Numbers are the public customer lines already in the app presets.
Where a phone line requires account verification before any menu,
the same question moves to the public web chat and the channel
change is recorded.

| ID | Company | Channel | Policy question | Flag or outcome it tests | Status |
|---|---|---|---|---|---|
| F1 | SKT | Phone 080-011-6000 | How many days after a plan change does the new plan apply, and how is the fee prorated in general? | Business days, conditional wording | Planned |
| F2 | LG U+ | Phone 080-019-7000 | In general, how long does a plan change take to apply, and can a general inquiry get a reference number? | Reference number present or absent | Planned |
| F3 | Coupang | Phone 1577-7011 | In general, after a return is received, within how many days is a refund processed? | Clock start condition | Planned |
| F4 | KakaoPay | Phone 1644-7405 | In general, how long does a refund to the original payment method take? | AI caller accepted or refused in fintech | Planned |
| F5 | Toss | Phone 1599-4905 | In general, how many business days does a refund take after approval? | Business day counting | Planned |
| F6 | KB Kookmin Card | Phone 1588-1688 | In general, how long does a card payment cancellation take to reflect? | Refusal pattern in card lines | Planned |
| F7 | KakaoBank | Phone 1599-3333 | In general, how long does an account closure refund of a remaining balance take? | Identity required boundary | Planned |
| F8 | Apple | Phone 1-800-275-2273 | In general, after a return is received, within how many days is a refund issued? | Clear timeframe, reference number | Planned |
| F9 | PayPal | Phone 1-888-221-1161 | In general, how long does a refund to a bank account take after it is sent? | Range answer, conditional wording | Planned |
| F10 | Capital One | Phone 1-800-227-4825 | In general, how long does a payment take to post? | Refusal or IVR only in US card lines | Planned |

## Reserve rows

Used only when a planned line is unreachable or requires identity
verification before any policy answer. A reserve attempt replaces
the ID it stands in for, and the replacement is noted in the log.

| Company | Channel | Policy question |
|---|---|---|
| Naver Pay | Web chat | In general, how long does a refund take after cancellation approval? |
| Bank of America | Phone 1-800-432-1000 | In general, how long does a payment take to post? |
| Venmo | Phone 1-855-812-4430 | In general, how long does a transfer to a bank take? |
| Discover | Phone 1-800-347-2683 | In general, how long does a refund take to appear? |
| Wells Fargo | Phone 1-800-869-3557 | In general, how long does a payment take to post? |
| Amex | Phone 1-800-528-4800 | In general, how long does a credit take to appear after a return? |

## What happens with each result

1. Policy answer with a timeframe: enter it in CallReceipt at
   once, with the company, the stated timeframe, conditions, and
   reference number status. Seal it, export the sealed JSON, and
   run the verify screen. Record the seal time and the first 12
   characters of the seal id below.
2. Policy answer with no timeframe: enter it, keep the no date
   flag visible, seal, export, verify.
3. Bot only or bot cannot commit: keep the masked transcript or
   notes, record the flags the engine raises, seal the record.
4. Refused, identity required, or IVR only: no receipt is created
   from an invented promise. The attempt is logged with the exact
   refusal wording in summary form.
5. Any answer that contradicts a published policy page: record
   both, with the page title and access date. Do not argue with
   the agent about it during the call.

## Record template (copy per attempt)

### F0 Company, channel, date

| Field | Value |
|---|---|
| Scenario ID | F0 |
| Date and time | YYYY-MM-DD HH:MM KST, and local time of the line |
| Company and category |  |
| Channel | Phone, web chat, or other, with the public number or page name |
| Caller disclosure | AI assistant disclosed at start: yes or no |
| Reached | Human, bot, IVR only, refused, identity required, unreachable |
| Question asked | Exact wording |
| Answer summary | Timeframe, clock start, conditions, next step if late |
| Reference number | None, or type plus last 2 characters |
| Flags raised | From the CallReceipt engine, listed as shown |
| Evidence grade | A transcript, B masked screenshots, or C summary notes |
| Evidence path | Masked file path, or none with reason |
| CallReceipt receipt | Created or not created, with reason |
| Seal | Seal time KST and UTC, seal id first 12 characters, verify result |
| Masking check | Phone suffix, agent name, order and reference numbers masked: yes |
| Notes | Anything that limits what this record proves |

## Masking and honesty checklist

- No personal email, real name, account, card, order, or address
  appears in this file, screenshots, or exported receipts.
- Agent names are replaced with agent. Phone numbers shown are
  public customer lines only.
- A summary is labeled summary. A synthetic example is labeled
  synthetic. Neither is presented as a transcript.
- A policy answer is labeled policy guidance. It is not a promise
  made to a specific customer and nothing was resolved.
- If an attempt is not run, the row says not run and why. Rows are
  never filled from memory of a different call.
- After the round, docs/facts.md is updated first with the new
  counts, then README and article, so every surface agrees.
