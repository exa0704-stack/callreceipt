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

## Deploy with Amplify

CallReceipt is a plain static HTML site — one `index.html`, no build step,
no backend, no database. It runs entirely on the Amplify free tier at
**$0 by design**.

### What the build settings mean

The `amplify.yml` in this repository records the no-build intent for a
console (Gen 1) git-connected deploy. For the **Amplify Gen 3 CLI**
(`aws amplifygen3`), the equivalent settings in `amplify.jsonc` are:

```jsonc
{
  "name": "callreceipt",
  "deploy": {
    "install": "true",
    "build": "true",
    "output_directory": "."
  }
}
```

- `install` and `build` are set to `"true"` (the shell no-op) because there
  is nothing to install or build.
- `output_directory` is `.` — the repository root, where `index.html` lives.

### Deploy with the Amplify Gen 3 CLI

```bash
# 1. Verify credentials
aws amplifygen3 app list

# 2. Create the app (reads amplify.jsonc; generates it if absent)
aws amplifygen3 create --name callreceipt

# 3. Deploy to the preview environment
aws amplifygen3 deploy

# 4. (Optional) Connect the GitHub repository for automatic git deploys
aws amplifygen3 app edit --git . --git-branch main
```

After step 3 the CLI prints a `Visit:` URL (the live site) and a `Monitor:`
URL (the Amplify console). The deploy uploads the working tree, runs the
no-op install and build, and serves `index.html` from the output directory.

To promote to production after confirming the preview looks correct:

```bash
aws amplifygen3 deploy -e production
```

### Deploy via the Amplify console (Gen 1 / git-connected)

Connect the repository under **Host web app → GitHub**. The `amplify.yml`
at the repository root is detected automatically. Build settings it encodes:

| Setting | Value |
|---|---|
| Install command | *(empty)* |
| Build command | `true` |
| Output directory | `.` |

No environment variables, secrets, backend, or paid add-ons are needed.

### Cost

The only resource is a single static file served from Amplify's CDN. The
app has no backend, no database, no AI API, and no audio upload. It stays
within the Amplify free tier indefinitely for typical usage.

## License

MIT — see [LICENSE](LICENSE).
