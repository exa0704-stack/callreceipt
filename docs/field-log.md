# Field log: AI assistant policy calls

Status: plan, record template, and records. Six attempts were
recorded first: F2 refused, F3 bot, F9 live advisor, F13 bot
with menu (2026-12-23 America/New_York), F10 identity required
(2026-12-24 KST), and F18 LG U+ bot answered off topic and was
sealed (2026-12-28 KST). Later on 2026-12-28 KST the remaining
14 planned rows were attempted through public web chat under
the channel change approved 2026-12-27, using reserve companies
where the planned company was login-walled or had no public
chat. Eight reserve attempts received an answer and were sealed
(F21 to F28 below). Six rows received no answer: F7, F8, F11,
F14, F16, and F20, blocked by login walls, app-only chat, bot
walls, or a demand to pick a specific hotel. No case or receipt
number was issued in any of the eight answered chats; Best Buy
stated explicitly that its chat cannot provide one. Later on
2026-12-28 KST six more reserve chats answered and were sealed
(F29, F31, F32, F33, F35, F36), reaching 18 answered cases.
IKEA, Chewy, Expedia, and Southwest were also tried and blocked
with no answer. No case or receipt number was issued in the six
new answered chats either. On 2026-12-29 KST ten more public
web chats answered and were sealed, reaching 28 answered cases.
No case or receipt number was issued in any of the ten.
An entry moves from planned to done only after a real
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

## Records

### F2 Amazon, web chat, 2026-12-23

| Field | Value |
|---|---|
| Scenario ID | F2 |
| Scenario type | Refund delay, US |
| Date and time | 2026-12-24 01:41 KST, 2026-12-23 11:41 America/New_York |
| Company and category | Amazon, shopping |
| Channel | Web chat attempt from https://www.amazon.com/ |
| Caller disclosure | No: refusal page reached before any chat opened, so no question was sent |
| Reached | Refused: AI agent access refused at the start gate |
| Question asked | None sent. Planned refund timeframe question was not delivered |
| Answer summary | No timeframe, clock start, condition, or next step was given. Refusal wording in summary form: continued access by an unauthorized AI agent violates the Conditions of Use |
| Reference number | None |
| Flags raised | REFUSED, NO_CASE_NUMBER, NO_DEADLINE (record flags; no receipt created) |
| Evidence grade | C summary notes |
| Evidence path | This record; no transcript exists because no chat opened |
| CallReceipt receipt | Not created: no promise was made |
| Seal | Not sealed: no receipt |
| Masking check | Yes |
| Notes | Policy guidance was not received and nothing was resolved. The refusal was accepted; no bypass was attempted |

### F3 Verizon, web chat, 2026-12-23

| Field | Value |
|---|---|
| Scenario ID | F3 |
| Scenario type | Moved deadline, US |
| Date and time | 2026-12-24 01:42 KST, 2026-12-23 11:42 America/New_York |
| Company and category | Verizon, telecom |
| Channel | Web chat, Verizon Assistant on the Contact us page |
| Caller disclosure | AI assistant disclosed at start: yes |
| Reached | Bot only; no human, no sign-in required |
| Question asked | Opening script with: if a promised callback or installation date has to move, how is the customer told, and can the new date get a reference number; usual notice timeframe, clock start, and reference number for a general inquiry. Closing check asked once |
| Answer summary | Customer is told through contact details on file. No universal notice timeframe or clock start: both depend on service, order type, and reason for the change. If the timeframe passes without notice, contact Customer Service to check order or ticket status. Whether a general inquiry can receive a reference number was not answered directly |
| Reference number | None issued |
| Flags raised | CONDITIONAL, NO_CASE_NUMBER, NO_DEADLINE |
| Evidence grade | C summary notes with short exact quotes |
| Evidence path | docs/field-evidence/f3-2026-12-23-sealed.json |
| CallReceipt receipt | Created as a policy guidance record with no due date |
| Seal | 2026-12-24 01:49:39 KST, 2026-12-23T16:49:39Z, seal id seal_7d756dbe, verify match true |
| Masking check | Yes |
| Notes | Policy guidance only, not a promise to a specific customer. Nothing was resolved |

### F9 Xfinity, web chat, 2026-12-23

| Field | Value |
|---|---|
| Scenario ID | F9 |
| Scenario type | Bot only, US |
| Date and time | 2026-12-24 01:43 KST, 2026-12-23 11:43 America/New_York |
| Company and category | Xfinity, telecom |
| Channel | Web chat from https://www.xfinity.com/national/ |
| Caller disclosure | AI assistant disclosed at start: yes |
| Reached | Live advisor, not bot only; no sign-in required. Menu choice: no Xfinity service |
| Question asked | Opening script with: usual timeframe for a billing correction, when it starts, and whether a general inquiry can receive a reference number |
| Answer summary | No billing correction timeframe or clock start was given. A third party system issue was said to block normal billing and account activity. Contacting back after 48 to 72 hours was suggested; that is a contact back window, not a billing correction timeframe |
| Reference number | None; advisor stated there is no reference |
| Flags raised | NO_CASE_NUMBER, NO_DEADLINE |
| Evidence grade | C summary notes with short exact quotes; agent name masked |
| Evidence path | docs/field-evidence/f9-2026-12-23-sealed.json |
| CallReceipt receipt | Created as a policy guidance record with no due date |
| Seal | 2026-12-24 01:49:40 KST, 2026-12-23T16:49:40Z, seal id seal_8aa8b05a, verify match true |
| Masking check | Yes |
| Notes | Planned bot only probe reached a live advisor instead; recorded as reached, not as bot only. Nothing was resolved |

### F13 AT&T, web chat, 2026-12-23

| Field | Value |
|---|---|
| Scenario ID | F13 |
| Scenario type | IVR only, US |
| Date and time | 2026-12-24 01:46 KST, 2026-12-23 11:46 America/New_York |
| Company and category | AT&T, telecom |
| Channel | Web chat, virtual assistant Andi from https://www.att.com/ |
| Caller disclosure | AI assistant disclosed at start: yes |
| Reached | Bot with menu, reachable without an account; sign in offered only for personalized answers and not used. No human reached |
| Question asked | Opening script with: how long a payment takes to post, when that timeframe starts, and whether a general inquiry can receive a reference number |
| Answer summary | Payments post immediately but can take up to two business days to appear online. Clock start was not stated, so no due date was computed. Reference number for a general inquiry was not answered |
| Reference number | None issued |
| Flags raised | NO_CASE_NUMBER, NO_DEADLINE |
| Evidence grade | C summary notes with short exact quotes |
| Evidence path | docs/field-evidence/f13-2026-12-23-sealed.json |
| CallReceipt receipt | Created as a policy guidance record with no due date |
| Seal | 2026-12-24 01:49:40 KST, 2026-12-23T16:49:40Z, seal id seal_a9a34649, verify match true |
| Masking check | Yes |
| Notes | Planned IVR only probe reached a bot conversation without an account; recorded as reached. Policy guidance only, nothing was resolved |

### F10 Naver Pay, web chat, 2026-12-24

| Field | Value |
|---|---|
| Scenario ID | F10 |
| Scenario type | Bot only, KR |
| Date and time | 2026-12-24 11:41 KST |
| Company and category | Naver Pay, shopping and payments |
| Channel | Web chat attempt from https://help.pay.naver.com/ via its chatbot and chat consultation link |
| Caller disclosure | No: login page reached before any chat opened, so no question was sent |
| Reached | Identity required: Naver account login required before the chat input appeared; bot or human could not be confirmed |
| Question asked | None sent. Planned refund timeframe question was not delivered |
| Answer summary | No timeframe, clock start, condition, or next step was given. The login form itself was the entry condition, with no separate explanation shown |
| Reference number | None |
| Flags raised | NO_CASE_NUMBER, NO_DEADLINE (record flags; no receipt created) |
| Evidence grade | C summary notes |
| Evidence path | This record; no transcript exists because no chat opened |
| CallReceipt receipt | Not created: no promise was made |
| Seal | Not sealed: no receipt |
| Masking check | Yes |
| Notes | Policy guidance was not received and nothing was resolved. No login or bypass was attempted, and no personal data or transaction was involved |

### F18 LG U+, web chat, 2026-12-28

| Field | Value |
|---|---|
| Scenario ID | F18 |
| Scenario type | Conflicting information, KR |
| Date and time | 2026-12-28 11:57 to 11:59 KST |
| Company and category | LG U+, telecom |
| Channel | Web chat, U+ chatbot at https://chatbot.lguplus.com/ (planned as phone 080-019-7000; channel change approved 2026-12-27, recorded as web chat, not a phone call) |
| Caller disclosure | AI assistant disclosed at start: yes |
| Reached | Bot only, opened without login; no human, no identity request |
| Question asked | Opening script with: how many days a plan change usually takes to apply, when that timeframe starts, and whether a general inquiry can receive a reference number. Closing check asked once |
| Answer summary | The bot answered off topic with purchase-review guidance and gave no plan-change timeframe, clock start, condition, or next step. The closing check was answered with a contract menu choice, not a next step |
| Reference number | None issued; whether one is possible was not answered |
| Flags raised | NO_CASE_NUMBER, NO_DEADLINE |
| Evidence grade | C summary notes with short exact quotes |
| Evidence path | docs/field-evidence/f18-2026-12-28-sealed.json |
| CallReceipt receipt | Created as a bot record with no due date; no policy answer was received |
| Seal | 2026-12-28 12:00:54 KST, 2026-12-28T03:00:54Z, seal id seal_fc4ec1cf, verify match true |
| Masking check | Yes |
| Notes | Published comparison: the LG U+ FAQ page (https://www.lguplus.com/support/online/faq, accessed 2026-12-28) states a mid-month plan change is billed pro rata, old plan before the change day and new plan from the change day, with no number of days stated. The bot gave no timeframe at all, so there is no numeric conflict, only an unanswered question. Policy guidance was not received and nothing was resolved |

### KR rows attempted 2026-12-28, not burned

These four attempts sent no question, so the rows stay planned
and can be attempted again. They are not results.

| ID | Company | What happened |
|---|---|---|
| F4 | SKT | Web chat attempt from https://www.tworld.co.kr/web/support moved to a T ID login page before any chat input opened. Identity required, no question sent, no login attempted |
| F6 | KakaoPay | Official help page https://support.kakaopay.com/web/faq-list/all rendered as a blank page after waiting and reloading. Whether a public web chat exists could not be confirmed, no question sent |
| F12 | KakaoBank | https://www.kakaobank.com/ could not be opened in this run, so no chat was reached and no question was sent. Not a refusal and not identity required |
| F16 | Toss | Official support page https://support.toss.im/ showed help search, FAQ, phone, email, and KakaoTalk routes but no public web chat input. No question sent |

Phone rows were not attempted by phone in these runs: these
runs had no outbound phone channel. Remaining phone rows moved
to public web chat under the 2026-12-27 channel change,
recorded above as web chat, never as phone calls. The table
above is the morning state of 2026-12-28; the reserve attempts
later that day are recorded in the next sections.

### Reserve attempts answered and sealed, 2026-12-28

Reserve companies were used where the planned company had no
public chat without login. A reserve attempt keeps its own F
number and never silently replaces the planned row. In every
chat the AI assistant disclosed itself first and asked only a
general policy question, usually the general return or refund
timeframe and whether the chat can give a case or receipt
number. No login, identity check, personal data, account or
order data, or transaction was involved. Evidence grade is C
summary notes for all eight; no transcript export exists, so
answers below are summaries, not quotes, except where marked.
Each record was sealed on the live backend and verified.

| ID | For row | Company and channel | Answer summary | Reference number | Seal |
|---|---|---|---|---|---|
| F21 | F1 Apple, login required at chat start | Best Buy Ask Blue, https://www.bestbuy.com/contact-us | Most returns within 15 days; My Best Buy Plus and Total members 60 days; purchases from Oct 30 to Dec 31 returnable until Jan 15, members Jan 31 | None; the chat stated explicitly it cannot provide a case or receipt number | 2026-12-28 19:51 KST, seal_b1869752, verify match, docs/field-evidence/f21-2026-12-28-sealed.json |
| F22 | F4 SKT, login gate | KT, https://myk.kt.com/view/chat, answered without login | Withdrawal and refund terms differ by product and service; generally possible within 7 days of receiving the contract, product terms must be checked. A KT baseline record already exists from 2026-12-22 | None issued, no guidance on issuance | 2026-12-28 19:51 KST, seal_ef3e6c77, verify match, docs/field-evidence/f22-2026-12-28-sealed.json |
| F23 | F5 PayPal, assistant required login | Target Ask Target, https://www.target.com/help | Most returns and exchanges within 90 days; Target owned brands within 1 year; without a receipt, ID check and store credit may apply | None issued, no guidance on issuance | 2026-12-28 19:51 KST, seal_8f517b3f, verify match, docs/field-evidence/f23-2026-12-28-sealed.json |
| F24 | F6 KakaoPay, help page blank again on retry | LG Electronics AI Chat, https://www.lge.co.kr/ai-commerce/aiAssistant | Return request within 7 days of purchase; exchange and refund within 14 days for a product defect; limits after installation, opening, or use | None issued, no guidance on issuance | 2026-12-28 19:51 KST, seal_a574d399, verify match, docs/field-evidence/f24-2026-12-28-sealed.json |
| F25 | F12 KakaoBank, no public web chat, app and KakaoTalk only | Korean Air AI chatbot, https://www.koreanair.com/, non-member | Ticket refund depends on fare rules and ticket type; a fee may apply when cancelling before departure; refund goes to the original payment method and timing varies | None issued, no guidance on issuance | 2026-12-28 19:51 KST, seal_dc994c5e, verify match, docs/field-evidence/f25-2026-12-28-sealed.json |
| F26 | F15 Wells Fargo, virtual assistant is mobile app only | Hilton chat, https://www.hilton.com/en/help-center/ | Cancellation policy differs by rate and hotel; most rates can be cancelled without fee 24 to 48 hours before arrival; prepaid and non-refundable rates are restricted | None issued, no guidance on issuance | 2026-12-28 19:51 KST, seal_1551c051, verify match, docs/field-evidence/f26-2026-12-28-sealed.json |
| F27 | F17 TD Bank, planned company reached | TD Bank virtual assistant, https://www.td.com/us/en/personal-banking/contact-us | Asked about a reference number, the assistant answered it was not sure what was meant and asked for different wording. Whether a number is possible stayed unconfirmed; no published policy comparison was made, so the conflicting information probe is incomplete | None issued, possibility unconfirmed | 2026-12-28 19:51 KST, seal_daa91c5f, verify match, docs/field-evidence/f27-2026-12-28-sealed.json |
| F28 | F19 Discover, public page did not open because access approval timed out | Best Buy Ask Blue, second chat with the same company as F21, recorded as such | Price match: if the price drops within the return and exchange window, the difference can be matched on request; holiday price guarantee for Oct 30 to Dec 31 purchases extends to Jan 15 | None; F21 already confirmed this chat cannot provide one | 2026-12-28 19:51 KST, seal_29033d44, verify match, docs/field-evidence/f28-2026-12-28-sealed.json |

Flags for F21 to F28: NO_CASE_NUMBER and NO_DEADLINE on all
eight, plus CONDITIONAL on F22, F25, and F26. No due date was
computed from any answer, because none was a promise to a
specific customer. Policy guidance only; nothing was resolved.

### Rows with no answer, 2026-12-28

These attempts received no policy answer. They are recorded
with the reason and are not counted as answered cases.

| ID | Planned company | Reserve tried | What happened |
|---|---|---|---|
| F7 | Capital One | Walmart | Capital One showed phone guidance only, no public chat, login required. Walmart chat moved to a login page |
| F8 | Amex | Home Depot | Amex page stated chat is available only after account login. Home Depot returned Access Denied, a bot wall |
| F11 | Bank of America | T-Mobile | No public web chat; Erica is in the app and login area. T-Mobile chat is in its app only, no web chat |
| F14 | U.S. Bank | United | Smart Assistant returned help search results only, no policy answer. United offered text consultation only, no web chat |
| F16 | Toss, no public web chat | Naver SmartBot, https://help.naver.com/ | Choosing a service moved to a Naver login page |
| F20 | Venmo | Hilton | Venmo chat is in the app only; the web offers phone and email. Hilton chat demanded a specific hotel be chosen before answering, so no general answer was received. Hilton had already answered F26, so this was a second contact |

Original companies blocked before a reserve answered: Apple
required account login at chat start (F1), PayPal Assistant
required login (F5), KakaoPay help page rendered blank again
(F6), KakaoBank has no public web chat (F12, confirmed
2026-12-28 by opening the public site; app chatbot and
KakaoTalk channel only), Wells Fargo virtual assistant is
mobile app only (F15), and Discover did not open because
public access approval timed out, so Discover itself was not
attempted (F19).

Count, stated coldly: of the 20 planned rows, 14 received an
answer (F2 refusal, F3, F9, F13, F10 identity required, F18,
and reserves F21 to F28), and 6 received no answer (F7, F8,
F11, F14, F16, F20). The 20 row target is attempted in full,
but only 14 of 20 produced an answer, and two of the eight new
answers came from the same company, Best Buy.

### Reserve attempts answered and sealed, second batch 2026-12-28

Six more reserve companies answered a general policy question in
public web chat after AI assistant disclosure, with no login,
identity check, personal data, account or order data, or
transaction. Evidence grade is C summary notes for all six; no
transcript export exists. Each record was sealed on the live
backend and verified with chainComplete true. Policy guidance
only; nothing was resolved.

| ID | Company and channel | Question | Answer summary | Reference number | Seal |
|---|---|---|---|---|---|
| F29 | Lowe's Ask Mylow, https://www.lowes.com/ | Return conditions | Most returns within 90 days; without a receipt, ID check may apply and returns may be limited | None; the chat stated explicitly it cannot issue a case or receipt number | 2026-12-28 22:11 KST, seal_59617723, verify match, docs/field-evidence/f29-2026-12-28-sealed.json |
| F31 | Marriott, https://help.marriott.com/s/ | Cancellation and refund | Standard reservations often allow fee-free cancellation until 2 days before check-in, but terms differ by property and rate | None; cannot issue | 2026-12-28 22:11 KST, seal_ecf30f85, verify match, docs/field-evidence/f31-2026-12-28-sealed.json |
| F32 | JetBlue, https://www.jetblue.com/contact-us | Baggage policy | One carry-on up to 22 x 14 x 9 inches and one personal item | None; cannot issue | 2026-12-28 22:11 KST, seal_df2a691c, verify match, docs/field-evidence/f32-2026-12-28-sealed.json |
| F33 | Samsung Electronics Service, https://www.samsungsvc.co.kr/ | Free repair period | Period differs by product group and part; core parts may have a longer period | None issued; possibility unconfirmed | 2026-12-28 22:11 KST, seal_9a6f7afa, verify match, docs/field-evidence/f33-2026-12-28-sealed.json |
| F35 | Hyundai, https://www.hyundaiusa.com/us/en | Warranty | Powertrain 10 years or 100,000 miles; new vehicle limited warranty 5 years or 60,000 miles | None issued | 2026-12-28 22:11 KST, seal_be5ae74a, verify match, docs/field-evidence/f35-2026-12-28-sealed.json |
| F36 | Crisp, https://crisp.chat/en/contact/ | Free trial conversion | After the trial ends, the account moves to a paid subscription or downgrades to the free plan | None; the chat stated explicitly it cannot issue a case or receipt number | 2026-12-28 22:11 KST, seal_657199c6, verify match, docs/field-evidence/f36-2026-12-28-sealed.json |

Blocked in this batch with no answer received: IKEA, Chewy,
Expedia, and Southwest. They are recorded as blocked attempts
and are not counted as answered cases.

Count, stated coldly: 20 answered cases in total, made of the
first 6 attempts, reserves F21 to F28, and reserves F29, F31,
F32, F33, F35, and F36. Blocked attempts with no answer are the
6 planned rows F7, F8, F11, F14, F16, and F20, plus IKEA,
Chewy, Expedia, and Southwest in this batch. Two answered cases
came from the same company, Best Buy. No case or receipt number
was issued in any answered chat.

### Reserve attempts answered and sealed, third batch 2026-12-29

Ten more companies answered a general policy question in public
web chat after AI assistant disclosure, with no login, identity
check, personal data, account or order data, or transaction.
Evidence grade is C summary notes for all ten; no transcript
export exists. Each record was sealed on the live backend and
verified with chainComplete true. Policy guidance only; nothing
was resolved. Reference number below means none was issued in
the chat; it does not prove issuance is impossible in every
channel.

| ID | Company and channel | Question | Answer summary | Reference number | Seal |
|---|---|---|---|---|---|
| F37 | UPS Virtual Assistant, ups.com help center | Delivery attempts and return | After three delivery attempts, a shipment may be returned | None issued | 2026-12-29 09:38 KST, seal_8fd52235, verify match, docs/field-evidence/f37-2026-12-29-sealed.json |
| F39 | American Airlines virtual assistant, aa.com | Check-in timing | Check-in opens 24 hours before departure | None issued | 2026-12-29 09:38 KST, seal_46ec390a, verify match, docs/field-evidence/f39-2026-12-29-sealed.json |
| F42 | Lenovo sales chat, lenovo.com | Return timing | Returns are handled within 30 days after delivery | None issued | 2026-12-29 09:38 KST, seal_227832e2, verify match, docs/field-evidence/f42-2026-12-29-sealed.json |
| F44 | Jeju Air AI assistant, jejuair.net | Domestic check-in timing | Domestic check-in is available until 30 minutes before departure | None issued | 2026-12-29 09:38 KST, seal_cd5fa36c, verify match, docs/field-evidence/f44-2026-12-29-sealed.json |
| F45 | HanaTour AI chat, hanatour.com | Cancellation fee | Cancellation fees apply in stages starting 30 days before departure | None issued | 2026-12-29 09:38 KST, seal_07553584, verify match, docs/field-evidence/f45-2026-12-29-sealed.json |
| F47 | Macy's automated assistant, macys.com | Return timing | Returns are accepted within 30 days after purchase | None issued | 2026-12-29 09:38 KST, seal_8999dc5e, verify match, docs/field-evidence/f47-2026-12-29-sealed.json |
| F48 | Nordstrom chat, nordstrom.com | Return timing | Returns are accepted within 60 days after purchase | None issued | 2026-12-29 09:38 KST, seal_cc9744e3, verify match, docs/field-evidence/f48-2026-12-29-sealed.json |
| F49 | Hertz chat, hertz.com | Cancellation | A standard pay-later reservation can be cancelled free of charge before pickup | None issued | 2026-12-29 09:38 KST, seal_36c93820, verify match, docs/field-evidence/f49-2026-12-29-sealed.json |
| F50 | Channel Talk public web chat | Subscription cancellation and refund | Cancellation switches the account to the free plan at once; paid fees are in principle not refunded | None issued | 2026-12-29 09:38 KST, seal_abbb3c67, verify match, docs/field-evidence/f50-2026-12-29-sealed.json |
| F51 | LiveChat public web chat | Subscription cancellation and refund | Cancellation takes effect at once; the unused period is not refunded | None issued | 2026-12-29 09:38 KST, seal_dc7f61e4, verify match, docs/field-evidence/f51-2026-12-29-sealed.json |

Blocked or no-answer rows in this batch are recorded without
inventing a reason: the planned primaries F38 Nike, F40 IHG,
F41 Dell, F43 CJ Logistics, and F46 Kia produced no answered
record and are not counted. Backup candidates Hyatt, Sephora,
Petco, Alaska Airlines, and KB Kookmin Bank also produced no
answered record in the material handed to this record update;
their attempt status and blocking reason are unconfirmed here,
so they are not counted as answered or as confirmed blocked.

Count, stated coldly, corrected 2026-12-30: 28 answered cases in
total. F2 Amazon refused the AI caller and F10 Naver Pay required
identity verification; neither chat opened, neither is counted as
answered, and neither was sealed. Two answered cases came from the
same company, Best Buy. No case or receipt number was issued in
any answered chat recorded in this log; that is expected for
account-free general inquiries and is not evidence that any
promise was broken. Of the 28 sealed records, 4 carry an answer
quote inside the sealed record and 24 were sealed without a
quote, with the answer summary kept in this log only.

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
