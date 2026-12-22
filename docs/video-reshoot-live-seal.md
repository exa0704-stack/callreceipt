# Demo video reshoot plan: live seal, no mock

Goal: replace the mock seal response in youtu.be/34ID3oSnVGw with a real
call to the live Lambda seal endpoint, filmed from the live origin so
CORS passes (Function URL CORS allows only
https://callreceipt.amplify.app, methods GET/POST/DELETE, headers
content-type and x-delete-token).

## Route A (preferred): film the live origin directly
1. Deploy current index.html + backend first; confirm live footer
   version/date and that DELETE /share works live (create a throwaway
   share, delete it with its token, GET returns 404). Do not film
   before this passes.
2. Open https://callreceipt.amplify.app/?lang=en in a clean browser
   profile at phone width (390x844), 100% zoom, no extensions.
3. Record screen (Playwright video or OS capture) while doing the real
   flow: three questions, receipt, tap "Seal with AWS", wait for the
   real sealed badge with server time, open verify, export, verify
   match. No fetch interception, no mock, no edited timestamps.
4. Capture network evidence alongside: HAR or devtools screenshot
   showing POST /seal 201 and GET /seal/<hash> 200 to the Lambda URL.
   Keep it in the repo docs as proof; do not show tokens on screen.
5. Narration must say the seal proves the hash existed by that time,
   not authorship or truth. No silent gaps over 0.5s at cuts; zoom or
   highlight the element being explained; total under 3 minutes,
   target about 60 seconds.
6. Upload unlisted, replace video link in README, article, project,
   and app footer in the same commit round; re-check all four.

## Route B (fallback): local proxy, still live backend
Only if the live origin cannot be filmed: serve index.html locally and
proxy /seal and /share to the Lambda URL from a tiny local server so
the browser sees same-origin. The seal is still created by the live
backend; disclose the proxy in the plan notes, never claim the page
origin was the live site. Route A is cleaner for judges; prefer it.

## Acceptance checks before publishing
- [ ] Seal badge time equals server sealedAt from GET /seal/<hash>
- [ ] No mock/intercept code in the recording setup
- [ ] Share-delete scene (optional): create share, delete it, reopen
      link shows invalid; delete token never visible
- [ ] Captions match narration; pronunciation checked
- [ ] Old video link replaced everywhere; audit table updated
