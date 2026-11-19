---
name: demo-video
description: >-
  Produce narrated demo videos of any web product (Salesforce Lightning orgs and Revenue Cloud, B2C/B2B Commerce, Business Manager, Agentforce, Loyalty, Data 360, Marketing Cloud, or any site) by driving the real app with Playwright, voicing each phrase with neural TTS, adding subtitles, title cards and music, and assembling with ffmpeg, locally or unattended in a Cursor Cloud Agent. Use when asked to record, script, rehearse, re-record, translate, shorten or deliver a demo video, product walkthrough or screencast with voice-over, in any language.
---

# Demo Video — Narrated Recordings of the Real Product

Record a demo the way a presenter would give it: the real product, a calm cursor, a voice that says what
happens while it happens, subtitles, chapter cards. No screen recorder and no video editor: a script of
scenes drives the browser, and the engine keeps voice, action and subtitle in sync phrase by phrase. Any agent
that can run shell commands can use it; it works on a Mac and in a Cursor Cloud Agent (Ubuntu VM).

`<engine>` below is the `engine/` folder next to this file: `.cursor/skills/demo-video/engine` from a repository
that ships the skill, or `~/.cursor/skills/demo-video/engine` for the personal install. A video project is a
folder with `video.config.mjs`, scene files and, locally only, `.local.json`; run every engine command from it.

## Quick Rules

1. **Tools first:** `sh <engine>/ensure.sh --check`. When it reports something missing, tell the user it
   installs ~300 MB into `~/.demo-video` (pinned Playwright + Chromium, ffmpeg, edge-tts) and run
   `sh <engine>/ensure.sh`; it ends with a 20 s self-test. In Cursor Cloud the environment Build already ran it.
2. **Script before code:** agree the brief and the prose script with the user, then `--estimate` the real voice
   length. Never record a script the user has not approved.
3. **Probe, rehearse, record, review:** `probe.mjs` each screen, `--rehearse` + contact sheet per scene,
   record scene by scene (`--only=`), `--assemble`, review every scene's contact sheet, then `--deliver`.
4. **Sign in by declaration:** sign-ins live in the config's `auth` and credentials in environment variables
   (Cursor Runtime Secrets in Cloud). Scenes call `ctx.signIn('<name>')`; nothing is ever printed.
5. **Data is real:** recording and rehearsing place orders, create quotes, send e-mails. Reset with the
   project's `prepare.mjs` before each take and report what was spent at delivery.
6. **Keep the conversation small:** long jobs in the background with output to a log; read `tail` and contact
   sheets only, never whole logs, videos or many screenshots.

## DO NOT

- **DO NOT** print, echo, log, commit or put on a command line a password, token, sfdx auth URL, frontdoor URL
  or saved session. Do not run `sf org display --verbose` or `sf org open --url-only` where output is captured.
- **DO NOT** let the voice explain what the screen does not show, or contradict it (numbers, names, counts).
- **DO NOT** run two recordings or rehearsals against the same environment at once; they share real data.
- **DO NOT** record against production orgs or customer data; use demo environments and blur what remains
  (`privacy.blur`).
- **DO NOT** commit `out/`, `.local.json`, `voice-samples/`, probe screenshots or master videos. Only the
  `--share` copy may be pushed, and only to the delivery branch of a private repository.
- **DO NOT** assume `--only` rebuilt the video: always `--assemble` after re-recording scenes.

## Entry Conditions

| Situation | Use this skill? | Notes |
|---|---|---|
| Record, re-record, translate, shorten or deliver a narrated demo video | Yes | Whole workflow below |
| Write or rehearse the script of a video | Yes | [script-writing](references/script-writing.md) |
| Run the recording unattended in a Cursor Cloud Agent | Yes | [cursor-cloud](references/cursor-cloud.md) |
| Prepare demo data the video needs | Yes, with the domain skill | `prepare.mjs` calls whatever the data skill documents |
| Live demo script or talk track without a video | No | Use the product or demo-script skill |
| UI test automation with assertions | No | Use Robot Framework / test skills |

## Before anything

1. Tools: Quick Rule 1. If `ensure.sh` fails, show its last lines and stop. Music is the user's own royalty-free
   tracks in `~/.demo-video/music`; without any, the video is delivered with voice only (say so).
2. Brief, agreed with the user before writing (ask only what is missing):
   - audience and goal (customer pitch, internal enablement, event loop without sound…);
   - length: short (< 5 min, one persona, one story) or long (20–40 min, chapters);
   - languages and voice (see [voices](references/voices.md));
   - personas and the data each one needs (accounts, orders, points, segments…);
   - systems shown, and anything that must never appear (other customers, prices, real e-mails, URLs);
   - brand: logo SVG, accent colour, partner logo; where to deliver.
3. Read the product notes for every system in the video:
   [Commerce](references/products/commerce.md) · [Lightning orgs, Agentforce, Loyalty, Data 360, Marketing Cloud Next](references/products/salesforce-platform.md) ·
   [Marketing Cloud Engagement](references/products/marketing-cloud-engagement.md) · [any other site](references/products/generic-web.md).

## Workflow

1. **Project:** copy `templates/project/` (with its `.gitignore`) to the video's folder and fill in
   `video.config.mjs`: brand, systems, `auth`, privacy, pronunciation, videos. `NOTES.md` keeps the state of the
   work for the next session; `WORDING.md` the agreed vocabulary.
2. **Script** in prose first, by chapters, and agree it with the user ([writing rules](references/script-writing.md)).
   Then `node <engine>/run.mjs --video=<v> --estimate` gives the real voice length.
3. **Probe** each screen before coding its scene:
   `node <engine>/probe.mjs /lightning/page/home --auth=<sign-in> --max=80` prints roles and names to aim at.
   Prefer `getByRole`/`getByText` over CSS.
4. **Scenes** ([API](references/scene-api.md)): one file per chapter or persona, each scene a list of
   `{ say, do }`. Slow things (sign-in, loads, agent replies, data set-up) go in `before` or `r.offCamera()`.
5. **Data set-up off camera**: `prepare.mjs` resets every persona to the state the script expects, by API.
6. **Rehearse** `--rehearse --only=<scene>`: actions without voice, one PNG per phrase. Look at
   `node <engine>/contact-sheet.mjs out/<video>/rehearsal --scene=<id>`, never at the raw PNGs one by one.
7. **Record** scene by scene (`--only=`), then `--assemble`. Run long recordings in the background with
   output to a log file and read only its tail ([production](references/production.md)).
8. **Review** every scene with `contact-sheet.mjs out/<video>/<scene>.mp4` against the script: what is said is
   on screen, counts match, nothing private shows, no `⚠ fallback click` in the log.
9. **Deliver** `--deliver` (a time-stamped copy of the version with music; `--share` adds a copy under 95 MB)
   and tell the user what is in each file, its length, and what was spent in the demo data.

## Rules that save hours

- One recording or rehearsal at a time per environment; they share real data.
- Never read logs, videos or many screenshots into the conversation: contact sheets and `tail` only.
- Secrets live in environment variables, `.local.json` (local) and `~/.demo-video/sessions` (0600); e-mail
  addresses are blurred on screen by default (`privacy.blur` for more patterns).
- Re-recording one scene does not rebuild the video: always `--assemble` after `--only`.
- Translating: same scenes, `t({ es, en })` for every phrase and every visible label in selectors, a second
  entry in `videos` with its locale and voice ([script-writing](references/script-writing.md#languages)).
- A video costs real money in model usage, mostly the conversation re-read across long waits: start it in a
  fresh chat, agree script and pronunciations before recording, batch the fixes ([cost](references/cost.md)).
- When something fails: [troubleshooting](references/troubleshooting.md).

## Files in this skill

| Path | What |
|---|---|
| `engine/run.mjs` | the recorder CLI: `--estimate`, `--rehearse`, `--only`, `--assemble`, `--deliver [--share]`, `--list` |
| `engine/login.mjs` | unattended sign-in (`auth` in the config): sf alias, sfdx auth URL or username + password |
| `engine/probe.mjs`, `engine/contact-sheet.mjs` | aim before coding; review recordings |
| `engine/redub.mjs`, `engine/voice-samples.mjs` | re-voice recorded phrases; sample voices and pronunciations |
| `engine/save-session.mjs` | sign-ins that need a person (MFA, SSO), local machines only |
| `engine/ensure.sh`, `engine/setup.sh`, `engine/toolchain/` | pinned installer (`--check`, `--install-only`, `--force`) |
| `engine/setup-clone.sh`, `engine/prepare-voice.mjs`, `engine/tts_clone.py`, `engine/toolchain/clone-requirements.txt` | the presenter's own voice, local only: install, record or import the reference, synthesise ([voices](references/voices.md#the-presenters-own-voice-engine-clone)) |
| `references/*.md` | [scene API](references/scene-api.md), [script writing](references/script-writing.md), [voices](references/voices.md), [production](references/production.md), [troubleshooting](references/troubleshooting.md), [cost](references/cost.md), [Cursor Cloud](references/cursor-cloud.md) |
| `references/products/*.md` | product notes, linked under **Before anything** |
| `templates/project/*.md` | the project template's `NOTES.md` and `WORDING.md`, copied with the template |

## Examples

**Short local video of a Lightning org.**
"Grábame 3 minutos en castellano de la org `acme`: la home del comercial y una oportunidad."
→ `ensure.sh --check`; copy the template to `demo-videos/acme/`; `auth: { org: { type: 'salesforce', alias: 'acme' } }`;
script agreed; `probe.mjs /lightning/page/home --auth=org`; scenes with `before: (r, ctx) => ctx.signIn('org')`;
rehearse, record, assemble, deliver.

**Unattended Cloud take.**
"Lanza en Cloud la grabación aprobada del vídeo Hefame."
→ Cloud Agent on the repository branch; secrets already in the environment; follow
[cursor-cloud](references/cursor-cloud.md): `ensure.sh --check`, `prepare.mjs status`, rehearse, record in the
background, review, `--deliver --share`, push the share copy to the delivery branch.

## Validation Checks

```bash
sh .cursor/skills/demo-video/engine/ensure.sh --check          # tools present at the pinned versions
for f in .cursor/skills/demo-video/engine/*.mjs; do node --check "$f" || echo "✗ $f"; done   # engine syntax
sh -n .cursor/skills/demo-video/engine/ensure.sh && sh -n .cursor/skills/demo-video/engine/setup.sh
cd <project> && node <engine>/run.mjs --video=<v> --list       # the scenes load
```

Before delivering: every scene's contact sheet reviewed, `grep -E '✗|⚠' out/rec-*.log` empty, and
`git status --short` shows no `out/`, `.local.json` or video file staged.
