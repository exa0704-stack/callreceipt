# CallReceipt tests

Reproducible tests for the shipped single-page app in [`../index.html`](../index.html).
They test the code that is actually deployed — nothing here copies the engine:

- **`extract.test.mjs`** (29 tests) — unit tests. `engine.mjs` slices the inline
  `<script>` in `../index.html` at the `const SCENARIOS` marker and evaluates only
  the DOM-free engine part before it (`extract`, `parseDeadline`,
  `addBusinessDays`, `normalizeCaseNumber`, `englishSummary`, `followUpScript`).
  3 unit cases (business days, deadline parsing, case-number normalization) +
  the 20 gold scenarios, checking flags and case number.
- **`ui.test.mjs`** (24 tests) — end-to-end through the real UI. Loads
  `../index.html` in [jsdom](https://github.com/jsdom/jsdom), selects each demo
  scenario, clicks **“Make my receipt”**, and reads the flags and case number
  back out of the rendered receipt, plus quick-receipt and follow-up-call
  (timeline / old-share-link) tests. No network: except for the mocked
  old-share-link test, the page is loaded without a `?r=` share id, so the
  optional share-link fetch never fires.
- **`scenarios_ko.json`** — the 20 synthetic Korean call scenarios with gold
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
npm run test:unit   # 29/29
npm run test:ui     # 24/24
```

## Expected output

`npm test` ends with (durations vary):

```
ℹ tests 96
ℹ suites 0
ℹ pass 96
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

i.e. **96/96 tests** including v3.test.mjs (WP1 dates, SMS S1–S9, 3-tap, timeline, compatibility, UI) (flags + case numbers
matching gold for all 20 demo calls), exit code 0.
