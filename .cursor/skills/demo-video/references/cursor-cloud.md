# Recording in a Cursor Cloud Agent

A Cloud Agent is an Ubuntu VM that clones the repository, starts from the environment's latest successful
Build and runs every command on its own. The whole video (sign-in, data reset, rehearsal, recording, voice,
assembly, delivery) runs there unattended; the user only agrees the script and reviews the result.

## What the environment must provide

| Need | Where it comes from |
|---|---|
| The skill | `.cursor/skills/demo-video/` in the repository (or a personal skill with **Sync Skills for Cloud Agents** on; automations only see repository skills) |
| Node 20+, Python 3.9+ with venv, fonts, Chromium libraries, sf CLI | the repository's `.cursor/environment.json` `install` command |
| Playwright + Chromium, ffmpeg, edge-tts at the pinned versions | `sh <engine>/ensure.sh` run by that `install` (self-test included) |
| Credentials | Runtime Secrets of the Cloud environment, read through the config's `auth` |
| Network | `*.salesforce.com`, `*.force.com`, `speech.platform.bing.com` (edge-tts), the package registries, GitHub |

In this repository that `install` is `bash .cursor/cloud/demo-video-install.sh` (system packages, sf CLI at a
pinned version, then `ensure.sh`). Builds read `.cursor/environment.json` from the default branch, so a run on
a feature branch that carries it first may start from a Build without the tools.

Check before any work: `sh <engine>/ensure.sh --check` must print `✓ ready` and `sf --version` must answer. If
not, run `bash .cursor/cloud/demo-video-install.sh` once (≈3 min) and tell the user the Build did not prepare it.

## Secrets

Credentials are Runtime Secrets: they reach the VM as environment variables and Cursor redacts them from the
transcript, tool output and commits. The project's `auth` names the variables; nothing else reads them.

| Variable (example names) | Type | Content |
|---|---|---|
| `<ORG>_LOGIN_URL` | Environment Variable | My Domain URL, e.g. `https://acme.my.salesforce.com` |
| `<ORG>_USERNAME`, `<ORG>_PASSWORD` | Runtime Secret | the demo user |
| `<ORG>_SFDX_AUTH_URL` | Runtime Secret | recommended for Salesforce orgs, see below |

**Why the sfdx auth URL.** Salesforce challenges a password sign-in from an IP outside the org's trusted
ranges when the browser has no device cookie, and a Cloud VM is always a fresh browser on an untrusted IP: the
org e-mails a verification code nobody can read. `ctx.signIn` therefore uses, in order: an sf alias already
authorised, the sfdx auth URL (no challenge), then username + password. The alternative is to add the Cloud
egress ranges as trusted IPs in the demo org (Setup → Network Access); they are published at
`https://cursor.com/docs/ips.json` and change over time, so prefer the auth URL.

The user creates it on their own machine, where the org is already authorised, without printing it:

```bash
sf org display -o <alias> --verbose --json | python3 -c "import json,sys; print(json.load(sys.stdin)['result']['sfdxAuthUrl'], end='')" | pbcopy
```

and pastes it straight into the Runtime Secret. It holds a refresh token: revoke it from the org (Setup →
Connected Apps OAuth Usage → Salesforce CLI) when the demo is over. Never ask for any credential in the chat.

## Run order

1. `ensure.sh --check`; then, in the project folder, `node <engine>/run.mjs --video=<v> --list`.
2. Sign-in smoke test: `node <engine>/probe.mjs /lightning/page/home --auth=<name> --max=20`. A failure prints
   the reason (missing variable, identity check, rejected password): report it and stop.
3. `node prepare.mjs status`, then the reset the script needs.
4. Rehearse every scene, review contact sheets, fix selectors in one batch.
5. Record in the background: `node <engine>/run.mjs --video=<v> > out/rec-<v>.log 2>&1 &`, then read only
   `tail -5` and `grep -E '✗|⚠'`. A full take of a 10-minute video takes 20–40 minutes.
6. Review every scene's contact sheet, re-take with `--only=` + `--assemble` where needed.
7. Deliver (below) and reset the demo data so the org is ready for a live demo.

## Delivery

The VM is temporary and the user cannot browse its disk, so the video has to leave it:

```bash
DEMO_VIDEO_DELIVER_TO="$PWD/out/deliver" node <engine>/run.mjs --video=<v> --deliver --share
```

Then push only the share copy (≤ 95 MB, under GitHub's 100 MB limit) to a dedicated branch of the **private**
repository, never to the working branch and never in a PR:

```bash
B=video/<project>-<yyyymmdd-hhmm>; W=$(mktemp -d)/deliver
git worktree add --detach "$W" && git -C "$W" switch --orphan "$B"
cp "out/deliver/<title> (share) <stamp>.mp4" "$W/"
git -C "$W" add -f . && git -C "$W" commit -m "video: <title>" && git -C "$W" push -u origin "$B"
git worktree remove --force "$W"
```

A separate worktree keeps the project checkout untouched for further takes.

Tell the user the branch name, the file, its length and size, and what demo data was spent. Masters stay in
the VM; if the user wants the full-quality master, deliver it the same way in parts or through a storage
service the user names.
