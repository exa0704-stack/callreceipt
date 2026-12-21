# CallReceipt tests

Reproducible tests for the shipped single-page app in [`../index.html`](../index.html).
Every DOM test pins the clock to 2026-12-15, so relative dates give the
same result on any run date; GitHub Actions runs the suite on push, on
pull requests, and daily on a schedule.
They test the code that is actually deployed, nothing here copies the engine:

- **`extract.test.mjs`** (31 tests), unit tests. `engine.mjs` slices the inline
  `<script>` in `../index.html` at the `const SCENARIOS` marker and evaluates only
  the DOM-free engine part before it (`extract`, `parseDeadline`,
  `addBusinessDays`, `normalizeCaseNumber`, `englishSummary`, `followUpScript`).
  3 unit cases (business days, deadline parsing, case-number normalization) +
  the 20 gold scenarios, checking flags and case number.
- **`ui.test.mjs`** (28 tests), end-to-end through the v5 screens. Loads
  `../index.html` in [jsdom](https://github.com/jsdom/jsdom), opens each demo
  example, and reads the flags and case number back out of the rendered
  receipt, plus one-sentence and follow-up-call (timeline / old-share-link)
  tests. No network: except for the mocked
  old-share-link test, the page is loaded without a `?r=` share id, so the
  optional share-link fetch never fires.
- **`v3.test.mjs`** (43 tests), dates, pasted messages, tap receipts,
  follow-up calls, compatibility, and the same flows through the screens.
- **`v4.test.mjs`** (34 tests), English messages, one question per screen,
  fresh-visitor regressions, and language switching.
- **`style.test.mjs`** (6 tests), no dash, ellipsis, arrow, or banned
  marketing words in the app and docs.
- **`lang.test.mjs`** (16 tests), v5 language separation. Dictionary keys
  match, Korean values carry no English words outside the allow list,
  English values carry no Hangul, every screen is audited in both
  languages (visible text, placeholders, aria labels, title, meta),
  original text is labelled, the legacy screen and lookbehind regex are
  gone from the source, English is the default screen language, and
  the cache header and deploy artifact configs are present.
- **`ai.test.mjs`** (22 tests), v6 on-device AI. Evidence gate unit tests
  (valid numbers, invented index, unknown topic, model date field, broken
  JSON, case sentence, conflict, merge, merge chronology, weak
  receipt, timeout), fake
  Translator, LanguageDetector, and LanguageModel objects in jsdom
  (buttons hidden when unsupported or unavailable, shown when
  downloadable, quote translation, one-tap confirm, invented facts
  rejected), the experimental recording screen and its
  editable fallback, the Whisper worker source, and the honest footer.
  No real model is downloaded in tests.
- **`holdout.test.mjs`** (1 test), the 10 synthetic holdout dialogues in
  `holdout.json`, written with gold flags before the engine was run on
  them. The test reports accuracy (first run 9/10 exact; after the v7.2
  English case-number fix the same set is 10/10 exact, which is no
  longer a holdout result).
- **`scenarios_ko.json`**, the 20 synthetic Korean call scenarios with gold
  `flags` / `case_number` (copied from the original kit's
  `data/scenarios_ko.json`).

## Run

Requires Node.js (developed on Node v24; any recent LTS with `node --test` works).

```sh
cd tests
npm install   # installs jsdom (devDependency only); node_modules/ is gitignored
npm test      # unit + UI
```

Or separately:

```sh
npm run test:unit   # 34/34
npm run test:ui     # 29/29
```

## Expected output

`npm test` ends with (durations vary):

```
ℹ tests 228
ℹ suites 0
ℹ pass 228
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

i.e. **228/228 tests** including v3, v4, v5 language, style, and v6 on-device AI tests (flags + case numbers
matching gold for all 20 demo calls), exit code 0.
