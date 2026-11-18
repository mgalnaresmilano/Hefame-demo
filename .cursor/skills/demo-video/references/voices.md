# Voices and pronunciation

Default engine: Microsoft neural voices through `edge-tts` (free, online, natural). Each phrase is generated
once and cached by its text + voice + rate (`out/_voice`), so re-takes cost nothing. `engine: 'say'` uses
macOS voices (offline, flatter).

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
