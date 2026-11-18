# Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `⚠ fallback click (6 s lost on screen)` | the locator matched something covered or zero-sized. Aim at the visible element (its label, its button), or `.filter({ visible: true })` |
| `✗ <scene>: Timeout …` + `error-<scene>.png` | look at the PNG first. Usually a changed label, a missing persona state (run the reset), an expired session, or a slow load: raise that wait inside `offCamera` |
| silence after a phrase | its action outlasted the voice: split the phrase or move the wait into `offCamera` |
| actions rush ahead of the voice | the phrase is long for one quick action: add `r.wait()` or a `point()` to pace it |
| the scene starts on the previous scene's page | add a `before` that navigates (it is off camera) |
| a card shows the previous page for a moment | build the card in `before` with `ctx.show(...)`, not in the first phrase |
| voice mispronounces a name | add a rule to `pronunciation`; check with `voice-samples.mjs` |
| `edge-tts` errors / no network | it retries 4 times; offline on a Mac, switch the video to `voice: { engine: 'say', name: 'Mónica' }` temporarily (`say` does not exist in Cloud) |
| the video has the old version of a scene | `--only` does not assemble: run `--assemble` |
| headless Chrome hangs with a user profile | do not record with a real Chrome profile; use `save-session.mjs` sessions |
| sign-in by script rejected (MFA, SSO, captcha) | locally: `save-session.mjs` once by the user, then `session:`. In Cloud: an sfdx auth URL secret for Salesforce orgs; other sites need a sign-in without MFA |
| the API rejects the persona's e-mail | some reject `@example.com`: use plus-addresses on a real domain |
| disk full mid-run | delete `out/<video>/<scene>/` folders of failed runs; record in parts |
| «Input is too long» / the agent loses the thread | logs, videos and screenshots were read into the conversation: use `tail`, `grep`, contact sheets; leave `NOTES.md` |
| shadow DOM components not found | Playwright role/text/CSS locators pierce open shadow roots; XPath does not. Closed roots: aim at the host and use the keyboard |
| content inside an iframe | `r.page.frameLocator('iframe[title=…]').getByRole(…)`; `probe.mjs --frame=` to explore it |
| a «hide this if present» step makes the scene crawl | `locator.evaluate(...).catch()` on an element that is not there waits the whole default timeout (60–90 s) before failing: pass `{ timeout: 1500 }` as the third argument |
| `sf org open` says «fetch failed» | the CLI's network call is flaky; `ctx.openOrg` retries and falls back to `sf org display` (instance + token) |
| `Salesforce sign-in stopped: the org asked to verify the identity` | a password sign-in from an untrusted IP with a fresh browser gets an e-mail code (every Cloud VM). Give the run the sign-in's sfdx auth URL secret ([cursor-cloud](cursor-cloud.md#secrets)), or trust the IP range in the demo org (Setup → Network Access) |
| `Cannot sign in: missing environment variable(s) …` | the secrets are not in this environment: add them in the Cloud environment (Runtime Secret) or export them in the local shell; then start a new agent run |
| `ensure.sh --check` says `pinned-versions` | `toolchain/` changed (new pinned versions): run `sh <engine>/ensure.sh` to reinstall |
| `Playwright not found` | the tool home is missing or another `DEMO_VIDEO_HOME` is set: `sh <engine>/ensure.sh` |
| a Lightning related-list title does not match `getByText(/^Title \(/)` | the count is a separate element: match the card with `locator('article').filter({ has: getByRole('heading', { name: /^Title/ }) })` |
