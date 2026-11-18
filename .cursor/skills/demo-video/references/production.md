# Recording, reviewing, delivering

## Running long jobs without losing the session

A full long video takes 30–90 minutes. Run it in the background with the output to a log, and look only
at the end of the log:

```
node <engine>/run.mjs --video=long-es > out/rec-long-es.log 2>&1      # run in background
tail -5 out/rec-long-es.log ; grep -E '✗|⚠' out/rec-long-es.log
```

Never paste a whole log, a video or dozens of screenshots into the conversation. If a long session is
handed to another agent or tab, leave a note in the project (`NOTES.md`): what is recorded, what data was
spent, what comes next.

Record scene by scene while building (`--only=`), and the whole video once at the end (or `--assemble` the
validated scenes). Order matters when scenes depend on each other (a basket built in one, paid in the next):
record those together, in order, and say so in the scene file's header.

## Before and after

A scene that shows the state *before* a real action (balance, history, an empty list) cannot be re-taken once
the action has happened: the screen would already show the result. Rehearse those scenes completely, check
their contact sheet, and record them before the action. If a flaw shows up later, trim the scene
(`ffmpeg -t` with a fade) rather than re-record it, or re-voice the phrase with `redub.mjs`: it mutes the old
voice in a time slot, voices the new phrase there and covers the old subtitle with a new band (the screen stays
as recorded, so the new words must still match it). Then `--assemble`, and update the scene file.

## Environment hygiene

- One recording or rehearsal at a time per environment: they share accounts, baskets and data.
- A rehearsal runs the real actions too (orders, points, sends).
- Sandboxes and trial orgs restart, sleep or expire: check the environment answers before a long take, and
  avoid known maintenance windows.
- Disk: frames are deleted after each scene, but a failed run can leave GBs in `out/<video>/<scene>/`.
  `du -sh out` before a long take.
- Sessions saved with `save-session.mjs` expire; a scene that lands on a login page means «ask for a new one».

## Review checklist (per scene, from its contact sheet)

- [ ] every phrase matches the screen at that moment (names, counts, amounts, language);
- [ ] nothing private: e-mails blurred, no other customers' data, no internal URLs or ids, no tokens;
- [ ] no spinner, error toast, cookie banner or «loading» on camera longer than a breath;
- [ ] the cursor is where the voice says; rings land on the right element;
- [ ] no `⚠ fallback click` in the log (6 s of nothing on screen);
- [ ] the system label matches what is on screen;
- [ ] the first frame of the scene is not a leftover of the previous one (add a `before`).

`node <engine>/contact-sheet.mjs out/<video>/<scene>.mp4 --every=3` and read the PNG.

## Delivering

`--deliver` copies `«title» DD-MM HHhMM.mp4`, the version with music, to `deliverTo` (default `~/Desktop/Demo videos`;
`DEMO_VIDEO_DELIVER_TO` overrides it). `--share` adds a copy under 95 MB for GitHub or e-mail; from a Cloud run,
that copy is what travels back to the user ([cursor-cloud](cursor-cloud.md#delivery)).
The voice-only master stays in `out/`; it is delivered only when the project has no music, or with
`deliverVoiceOnly: true` (then both, labelled with `deliverLabels`).
Keep earlier versions in a subfolder rather than overwriting them. Tell the user: length of each file,
what changed since the previous version, and which demo data was spent (orders, vouchers, points), so the
environment can be reset before a live demo.

Music: royalty-free tracks the user owns, in `~/.demo-video/music`. The voice version is the master; the
delivered one ducks the music under the voice automatically (`musicLevel` 0.08–0.16).
