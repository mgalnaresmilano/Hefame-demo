# Voices and pronunciation

Default engine: Microsoft neural voices through `edge-tts` (free, online, natural). Each phrase is generated
once and cached by its text + voice + rate (`out/_voice`), so re-takes cost nothing. `engine: 'say'` uses
macOS voices (offline, flatter). `engine: 'clone'` speaks with the presenter's own voice
([below](#the-presenters-own-voice-engine-clone)).

## Voices that work well

| Language | Male | Female |
|---|---|---|
| Spanish (Spain) | `es-ES-AlvaroNeural` ✓ | `es-ES-ElviraNeural`, `es-ES-XimenaNeural` |
| Spanish (Mexico / US) | `es-MX-JorgeNeural` | `es-MX-DaliaNeural` |
| English (US) | `en-US-AndrewNeural` ✓, `en-US-BrianNeural` | `en-US-AvaNeural`, `en-US-EmmaNeural` |
| English (UK) | `en-GB-RyanNeural` | `en-GB-SoniaNeural` |
| Portuguese | `pt-PT-DuarteNeural`, `pt-BR-AntonioNeural` | `pt-PT-RaquelNeural`, `pt-BR-FranciscaNeural` |
| French | `fr-FR-HenriNeural` | `fr-FR-DeniseNeural` |
| Italian | `it-IT-DiegoNeural` | `it-IT-ElsaNeural` |
| German | `de-DE-ConradNeural` | `de-DE-KatjaNeural` |

✓ = used in delivered customer videos. All voices: `~/.demo-video/venv/bin/edge-tts --list-voices`.
Rate: `'+0%'` is a good default; `'-7%'` for dense technical content; never above `+10%`.

## Pronunciation

The subtitle shows the real text; the voice gets a rewritten copy. Rules apply in order: the video's
`pronunciation`, the project's `pronunciation[lang]`, then the built-in table for the language
(`engine/pronunciation/<lang>.mjs`; `builtinPronunciation: false` turns it off).

The Spanish table writes English names the way a Spanish speaker says them in English («Séilsfors»,
«Bi tu Si Cómers», «Éyentfors», «Déita Claud», «Márketing Claud») plus numbers and units («129 €» →
«129 euros», «20 %» → «20 por ciento»). Entries marked ✓ were approved by ear; check the others, and every
brand name, before a long recording:

```
node <engine>/voice-samples.mjs --voice=es-ES-AlvaroNeural --lang=es "Bienvenidos a Acme Foods" "Marketing Cloud Next y Data 360"
```

It writes `voice-samples/NN.mp3` and prints what the voice was really given. Let the user listen and pick;
add their choice to the project's `pronunciation` (brand names) or to the built-in table (product names
everyone will need) with a ✓.

Write the rule for the full name before its parts (`Acme Rewards` before `Acme`), and use `\b` for
short words (`\bOCI\b`).

## The presenter's own voice (`engine: 'clone'`)

A local voice clone with [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) (MIT): one
recording of the presenter, then any phrase in any of its languages (es, en, pt, fr, it, de and more) in that
voice. Local machines only: about 3 GB of model and torch, and the recording is biometric data.

1. Once per machine: `sh <engine>/setup-clone.sh` (Python 3.10–3.12, `~/.demo-video/clone-venv`, pinned in
   `toolchain/clone-requirements.txt`; the model downloads on first use). Apple Silicon runs it on MPS.
2. Once per presenter: they read a natural paragraph for 20–45 s in a quiet room, and the engine keeps the
   best 20 s, filtered and normalised:
   `! node <engine>/prepare-voice.mjs --record=45 --name=<name>` (Mac microphone; `--mic=<n>` picks another)
   or `node <engine>/prepare-voice.mjs <file.wav|m4a> --name=<name>` for an existing recording.
   It writes `~/.demo-video/voices/<name>.wav` (mode 0600).
3. In the video: `voice: { engine: 'clone', name: '<name>' }`, with `lang` set per video. The same recording
   voices the English or Portuguese version: add another `videos` entry with that `lang`.
4. Sample before a long take: `node <engine>/voice-samples.mjs --engine=clone --voice=<name> --lang=es "…"`.
   Optional tuning in `voice`: `exaggeration` (0.5; higher is more expressive), `cfg_weight` (0.5; lower is
   slower and calmer), `temperature` (0.8), `seed` (7). Changing the recording or the tuning re-voices
   everything; otherwise the cache holds.

About 20–40 s per phrase on an M-series Mac, plus 25 s to load the model, so `--estimate` a long video once
and let the cache serve the takes. Every clip carries Resemble's inaudible Perth watermark.

The clone garbles digits («4,58» comes out as «4,98»), so in Spanish the engine writes every figure out in
words before voicing it (`pronunciation/numbers-es.mjs`: thousands, decimals, signs, and the gender of the
noun that follows, «doscientas unidades»). Write figures in the script as they appear on screen. The output
is deterministic for a given text and seed: a phrase that comes out wrong (a word repeated, a tail cut) is
fixed by rewording it, which voices it anew. Check a long take by ear, or transcribe it locally.

**DO NOT** commit, upload or copy the recording (`~/.demo-video/voices/`) to a repository or a Cloud
agent, and clone only the voice of the person asking, with their consent.
