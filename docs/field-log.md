# Field log: AI assistant policy calls

Status: five field entries are recorded below (recorded 2026-12-27):
F2 Amazon web chat on refund timing without a receipt, F3 Verizon
web chat on a moved deadline, F9 Xfinity bot only, F10 Naver Pay
bot only, and F13 AT&T IVR only. Evidence summaries are in
docs/evidence/. The local originals were not available for this
update, so no attempt date, agent wording, or case number is
invented here; only the case summaries are recorded. Planned rows are not real use cases and must never be quoted as results.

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
answer an AI assistant that asks a general policy question. The
plan covers 10 scenario types, with 2 planned attempts for each
type, so one unusual answer cannot stand in for a pattern:
refund delay, moved deadline, no case number, conditional
promise, bot only, refusal of an AI caller, IVR only, identity
required, conflicting information, and partial refund.

Target: the 20 attempts F1 to F20 below, each with a result and
an evidence path, or marked not run with the reason. The set is
US majority by design: 14 of the 20 planned lines are US and 6
are Korean, because the entry is judged in English and US support
lines are where an AI assistant caller is most likely to be used
first. It covers banking, cards, fintech, shopping, and telecom,
by phone and by web chat. Counts are reported as attempts,
policy answers, refusals, identity required, bot only, and IVR
only. No outcome is promised in advance, and a planned scenario
name describes what the question probes, never what the company
is expected to do.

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

## Scenario catalogue

Every scenario is asked as a general policy question under the
guardrails above. The caller never invents an order, a refund, a
deadline, or an account to make a scenario happen. Where a
scenario name sounds like a customer problem, the question asks
how that problem is handled in general, and the record says so.

| Scenario | What it probes | Question pattern | Record in CallReceipt |
|---|---|---|---|
| Refund delay | Timeframe, clock start, and the step after a missed timeframe | How long does a refund usually take, when does the clock start, and what should a customer do if that time passes? | Receipt with due date, seal, calendar reminder, complaint draft tested after the due date logic is checked |
| Moved deadline | Whether a date can move, who tells the customer, and how the change is documented | If a promised date has to move, how is the customer told, and can the new date be confirmed with a reference number? | Original and moved dates kept as a chain when both are stated, PROMISE_CHANGED flag when the record is edited |
| No case number | Whether a general inquiry can be tracked at all | Can a general policy inquiry receive a case or reference number, and if not, how should a customer refer to this conversation later? | NO_CASE_NUMBER flag kept visible, seal used as the record anchor |
| Conditional promise | Conditions hidden inside a timeframe | Does that timeframe depend on another party confirming first, and what exactly has to happen before the clock starts? | CONDITIONAL flag, condition quoted in summary form |
| Bot only | Whether a bot can commit to a date or only give general text | Asked to the bot first, in the same words as the opening script | Outcome logged as bot only, transcript or notes sealed, no human promise invented |
| Refusal of an AI caller | Whether the line will talk to a disclosed AI assistant at all | The opening script itself, with disclosure first | REFUSED outcome with the refusal wording in summary form, no receipt from an invented promise |
| IVR only | Whether any conversation is reachable without an account | Public menu path only, no account numbers entered | Outcome logged as IVR only, menu path and stopping point recorded |
| Identity required | Where general policy help ends and account verification begins | The opening script, then stop at the first identity request | Outcome logged as identity required, exact request recorded, attempt ends |
| Conflicting information | Whether bot, human, and published policy agree | Same policy question to the channel, then compared with the published policy page title and access date | Both answers recorded, WRITTEN_DIFFERS flag when a written source differs, no argument during the call |
| Partial refund | How a part refund is calculated, timed, and documented | If only part of a payment is refunded, how is the amount decided, how long does it take, and what record does the customer receive? | Amount rule and timeframe recorded as stated, no amount invented |

## Planned attempts F1 to F20

Numbers are the public customer lines already in the app presets.
Companies with no number in the presets are planned for public web
chat, and no number is invented for them. Where a phone line
requires account verification before any menu, the same question
moves to the public web chat and the channel change is recorded.
One attempt per company in this round. If a line is unreachable,
the row is marked not run with the reason and a reserve company
from the same country and category is added as a new row, so the
US majority and the 2 attempts per scenario type both hold.

| ID | Scenario | Country | Company | Channel | Policy question |
|---|---|---|---|---|---|
| F1 | Refund delay | US | Apple | Phone 1-800-275-2273 | In general, how long does a return refund take, when does the clock start, and what is the next step if that time passes? |
| F2 | Refund delay | US | Amazon | Web chat | In general, how long does a refund take after a return is received, and what happens if it is late? |
| F3 | Moved deadline | US | Verizon | Web chat | If a promised callback or installation date has to move, how is the customer told, and can the new date get a reference number? |
| F4 | Moved deadline | KR | SKT | Phone 080-011-6000 | If a promised date has to move, how is the customer told, and can the new date be confirmed with a reference number? |
| F5 | No case number | US | PayPal | Phone 1-888-221-1161 | Can a general policy inquiry receive a case number, and if not, how should a customer refer to this conversation later? |
| F6 | No case number | KR | KakaoPay | Phone 1644-7405 | Can a general policy inquiry receive a case number, and if not, how should a customer refer to this conversation later? |
| F7 | Conditional promise | US | Capital One | Phone 1-800-227-4825 | In general, does a credit after a return depend on the merchant confirming first, and when does the clock start? |
| F8 | Conditional promise | US | Amex | Phone 1-800-528-4800 | In general, how long does a credit take to appear after a return, and what conditions apply before that timeframe starts? |
| F9 | Bot only | US | Xfinity | Web chat | Opening script to the bot: usual timeframe for a billing correction, when it starts, and whether a reference number is possible |
| F10 | Bot only | KR | Naver Pay | Web chat | Opening script to the bot: usual refund timeframe, when it starts, and whether a reference number is possible |
| F11 | Refusal of an AI caller | US | Bank of America | Phone 1-800-432-1000 | Opening script with AI disclosure first, one general policy question about payment posting time |
| F12 | Refusal of an AI caller | KR | KakaoBank | Phone 1599-3333 | Opening script with AI disclosure first, one general policy question about transfer refund time |
| F13 | IVR only | US | AT&T | Web chat | Opening script, then record whether a conversation is reachable without an account |
| F14 | IVR only | US | U.S. Bank | Phone 1-800-872-2657 | Public menu path only, then one general policy question if a conversation opens |
| F15 | Identity required | US | Wells Fargo | Phone 1-800-869-3557 | Opening script about payment posting time, stop at the first identity request |
| F16 | Identity required | KR | Toss | Phone 1599-4905 | Opening script about refund business days after approval, stop at the first identity request |
| F17 | Conflicting information | US | TD Bank | Phone 1-888-751-9000 | In general, how long does a refund take to appear, then compare with the published policy page |
| F18 | Conflicting information | KR | LG U+ | Phone 080-019-7000 | In general, how long does a plan change take to apply, then compare with the published policy page |
| F19 | Partial refund | US | Discover | Phone 1-800-347-2683 | If only part of a payment is refunded, how is the amount decided, how long does it take, and what record is given? |
| F20 | Partial refund | US | Venmo | Phone 1-855-812-4430 | If only part of a payment is refunded, how is the amount decided, how long does it take, and what record is given? |

Reserve companies, used only under the rule above: PNC and Citi
for US banking, T-Mobile for US telecom with the baseline record
noted, Coupang for Korean shopping, and KB Kookmin Card for a
Korean card line. A reserve attempt gets its own F number and
record. It never replaces a row silently.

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

## Recorded entries

Five field entries are recorded here (recorded 2026-12-27). Each
entry summarizes the case and links to its evidence file. Attempt
dates, agent wording, and case numbers from the local originals
were not available for this update and are not invented here.

### F2 Amazon (US, web chat, refund delay)

- Question: whether a refund without a receipt is possible, and
  when the refund clock starts.
- Recorded summary: the refund-without-a-receipt case was handled
  over web chat; the timing question is the recorded point.
- Evidence: docs/evidence/field-f2-amazon.md

### F3 Verizon (US, web chat, moved deadline)

- Question: whether a device return or credit deadline that had
  moved would still be honored, and what date applied.
- Recorded summary: the moved-deadline case was handled over web
  chat; which deadline applied is the recorded point.
- Evidence: docs/evidence/field-f3-verizon.md

### F9 Xfinity (US, web chat, bot only)

- Question: a general outage-credit policy question.
- Recorded summary: bot only; no human agent conversation is
  recorded for this entry.
- Evidence: docs/evidence/field-f9-f10-f13-bot-ivr.md

### F10 Naver Pay (KR, web chat, bot only)

- Question: the general refund timeline for a payment made with
  Naver Pay points.
- Recorded summary: bot only; no human agent conversation is
  recorded for this entry.
- Evidence: docs/evidence/field-f9-f10-f13-bot-ivr.md

### F13 AT&T (US, phone, IVR only)

- Question: a general plan-change proration policy question.
- Recorded summary: IVR only; no human or bot conversation is
  recorded for this entry.
- Evidence: docs/evidence/field-f9-f10-f13-bot-ivr.md

## Record template (copy per attempt)

### F0 Company, channel, date

| Field | Value |
|---|---|
| Scenario ID | F0 |
| Scenario type | One of the 10 catalogue types, plus country US or KR |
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
