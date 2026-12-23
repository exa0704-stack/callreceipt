// Loads the extraction engine exactly as shipped in ../index.html.
//
// The app is a single static page: the engine (pure functions, no DOM) is the
// first part of its inline <script>, followed by `const SCENARIOS = [...]`
// and the DOM/UI wiring. We slice the script at the SCENARIOS marker and
// evaluate only the engine part, so these tests always run against the code
// that is actually deployed — never a copied/forked version of it.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
export const indexHtmlPath = join(here, '..', 'index.html');
export const indexHtml = readFileSync(indexHtmlPath, 'utf8');

const scriptMatch = indexHtml.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error('index.html: inline <script> not found');

const marker = 'const SCENARIOS';
const cut = scriptMatch[1].indexOf(marker);
if (cut === -1) throw new Error(`index.html: "${marker}" marker not found — engine/UI boundary moved?`);

const engineSource = scriptMatch[1].slice(0, cut);
for (const name of ['extract', 'parseDeadline', 'addBusinessDays', 'normalizeCaseNumber', 'englishSummary', 'followUpScript', 'googleCalendarUrl', 'addFollowUpCall', 'normalizeReceipt', 'extractCaseNumber', 'maskSensitive', 'parseSms', 'makeTapReceipt', 'applySmsToReceipt', 'resolveReceipt', 'receiptState', 'dDayLabel', 'sortReceipts', 'calendarOrder', 'promiseToIcs', 'reminderPromise', 'receiptUid', 'parseAiGate', 'mergeAiSuggestions', 'numberedSentences', 'aiWeakReceipt', 'withTimeout', 'complaintDraft', 'sharePayload', 'fmtSealTime', 'smsConditional']) {
  if (!engineSource.includes(`function ${name}`)) {
    throw new Error(`index.html: engine function ${name} not found before SCENARIOS marker`);
  }
}

// The engine part is DOM-free, so it can be evaluated in plain Node.
export const { extract, parseDeadline, addBusinessDays, normalizeCaseNumber, englishSummary, followUpScript, googleCalendarUrl, addFollowUpCall, normalizeReceipt, extractCaseNumber, maskSensitive, parseSms, makeTapReceipt, applySmsToReceipt, resolveReceipt, receiptState, dDayLabel, sortReceipts, calendarOrder, promiseToIcs, reminderPromise, receiptUid, parseAiGate, mergeAiSuggestions, numberedSentences, aiWeakReceipt, withTimeout, complaintDraft, sharePayload, fmtSealTime, smsConditional } =
  new Function(`${engineSource}\nreturn { extract, parseDeadline, addBusinessDays, normalizeCaseNumber, englishSummary, followUpScript, googleCalendarUrl, addFollowUpCall, normalizeReceipt, extractCaseNumber, maskSensitive, parseSms, makeTapReceipt, applySmsToReceipt, resolveReceipt, receiptState, dDayLabel, sortReceipts, calendarOrder, promiseToIcs, reminderPromise, receiptUid, parseAiGate, mergeAiSuggestions, numberedSentences, aiWeakReceipt, withTimeout, complaintDraft, sharePayload, fmtSealTime, smsConditional };`)();
