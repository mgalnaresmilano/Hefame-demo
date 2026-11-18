# Project, scenes and recorder API

## Project layout

```
my-demo/
  video.config.mjs     brand, systems, videos (one entry per language/length)
  scenes/*.mjs         scene files (export default a function that returns scenes)
  prepare.mjs          off-camera data set-up and resets (by API)
  logo.svg             brand logo; optional partner logo
  .local.json          local-only secrets (demo shoppers…): gitignored, never printed. Cloud: environment variables
  out/                 recordings: gitignored, can take GBs while recording
```

Run everything from the project folder: `node <engine>/run.mjs --video=<name> [...]`.

| Flag | Does |
|---|---|
| (none) | records every scene, assembles, adds the music version |
| `--only=a,b` | re-records those scenes only (then run `--assemble`) |
| `--assemble` | joins the recorded scenes, normalises loudness, music version |
| `--rehearse [--only=]` | runs the actions without voice or capture; PNG per phrase in `out/<video>/rehearsal` |
| `--estimate [--only=]` | generates the voice and prints the length per scene |
| `--list` | scene ids and phrase counts |
| `--deliver` | copies the version with music to `deliverTo` with the time in the name (`deliverVoiceOnly: true` adds the voice-only one) |
| `--deliver --share[=MB]` | also writes a two-pass copy under `MB` (default `shareMaxMB` or 95), for GitHub or e-mail |

Environment: `DEMO_VIDEO_HOME` (tool home, default `~/.demo-video`), `DEMO_VIDEO_CHROMIUM` (another
Chromium), `FFMPEG`, `DEMO_VIDEO_PYTHON`, `DEMO_VIDEO_DELIVER_TO` (overrides `deliverTo`), plus the variables
each `auth` entry names.

## video.config.mjs

```js
export default {
    brand: { name: 'Acme', logo: 'logo.svg', partnerLogo: 'salesforce.svg', accent: '#0b5cd5', ink: '#0f172a', tint: '#e8f0fb' },
    // The label + coloured dot left of every subtitle: which system the viewer is looking at
    systems: {
        store: { label: 'Acme · B2C Commerce', color: '#34d399' },
        agent: { label: 'Agentforce', color: '#a78bfa' },
        org: { label: 'Salesforce · Data 360', color: '#38bdf8' },
        card: { label: 'Acme', color: '#94a3b8' },
    },
    baseUrl: 'https://store.example.com/acme/en-GB',   // ctx.go('/path') prefixes it; a video can override it
    timezone: 'Europe/Madrid',
    privacy: { blur: ['[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+', '\\b4111 ?1111 ?1111 ?1111\\b'] },  // regex sources
    pronunciation: { es: [[/Acme/g, 'Ácmi']] },        // project words first, then the built-in table
    // Unattended sign-ins: values come from environment variables (Cursor Runtime Secrets), never from this file
    auth: {
        org: { type: 'salesforce', alias: 'acme', loginUrlEnv: 'ACME_LOGIN_URL', usernameEnv: 'ACME_USERNAME',
               passwordEnv: 'ACME_PASSWORD', sfdxAuthUrlEnv: 'ACME_SFDX_AUTH_URL' },
        portal: { type: 'form', loginUrlEnv: 'PORTAL_URL', usernameEnv: 'PORTAL_USER', passwordEnv: 'PORTAL_PASSWORD',
                  selectors: { submit: 'button:has-text("Sign in")' }, success: '/dashboard' },
    },
    music: ['track-a.mp3', 'track-b.mp3'],             // in ~/.demo-video/music, or paths; [] = voice only
    musicLevel: 0.11,
    deliverTo: '~/Desktop/Acme videos',
    videos: {
        'long-es': { title: '1 - Acme - The store (ES)', scenes: './scenes/long.mjs', lang: 'es', locale: 'es-ES',
                     voice: { name: 'es-ES-AlvaroNeural', rate: '+0%' }, output: 'acme-long-es' },
        'long-en': { title: '1 - Acme - The store (EN)', scenes: './scenes/long.mjs', lang: 'en', locale: 'en-GB',
                     voice: { name: 'en-US-AndrewNeural' }, output: 'acme-long-en', baseUrl: 'https://…/en-GB' },
        backoffice: { scenes: './scenes/bm.mjs', lang: 'en', session: 'bm' },   // starts signed in (save-session.mjs)
    },
};
```

## A scene file

```js
export default ({ lang, t, cards, secrets }) => [
    {
        id: 'cover', system: 'card',
        before: (r, ctx) => ctx.show(cards.cover({ eyebrow: 'Salesforce B2C Commerce', title: 'Acme,', highlight: 'the store', subtitle: '…', chips: ['Search', 'Agentforce'] })),
        phrases: [{ say: t({ en: 'Welcome to Acme.', es: 'Bienvenidos a Acme.' }) }],
    },
    {
        id: 'search', system: 'store',
        before: (r, ctx) => ctx.go('/'),                          // off camera: the scene opens on the result
        phrases: [
            { say: t({ en: 'Jane searches in her own words.', es: 'Jane busca con sus palabras.' }),
              do: (r) => r.type(r.page.getByRole('combobox', { name: /search|buscar/i }), t({ en: 'a warm jacket', es: 'una chaqueta de abrigo' })) },
            { say: t({ en: 'And gets what she meant.', es: 'Y encuentra lo que quería decir.' }),
              do: async (r, ctx) => {
                  await r.page.keyboard.press('Enter');
                  await r.offCamera(() => r.page.getByRole('heading', { level: 1 }).waitFor());   // the wait is cut
                  await r.point(r.page.getByRole('main').getByRole('link').first());
              } },
        ],
    },
];
```

Scene fields: `id` (unique, the file name), `system` (key of `systems`), `before(r, ctx)` (off camera),
`phrases`, `after(r, ctx)` (off camera, after the last frame), `tail` (seconds held at the end, 0.6),
`fade` (true), `white` (a full white page with no subtitle band: closing logos), `mobile` (the page is a
phone screen, centred on a light background: `await r.page.setViewportSize({ width: 390, height: 790 })` in
`before` and back to `{ width: 1600, height: 790 }` in `after`; see the self-test's `phone` scene).

Phrase fields: `say` (voice and subtitle; a string, or a function `(ctx) => string` read when the scene
starts, after its `before`, to voice what is on screen: `(ctx) => \`${ctx.state.points} points\``), `do(r, ctx)` (the action, starts with the voice), `system`
(changes the label from this phrase on), `gap` (silence after it, 0.55 s).

Timing: a phrase lasts max(voice, action) + gap. A long action under a short phrase leaves silence; split it,
or move the slow part into `r.offCamera()`.

## Recorder `r`

| Call | Does |
|---|---|
| `r.page` | the Playwright page being recorded |
| `r.click(loc, { before, after })` | moves the visible cursor, clicks; hidden radios/checkboxes → their label |
| `r.point(loc, ms)` | cursor to the element and a highlight ring around it |
| `r.type(loc, text, { delay })` | clicks and types visibly |
| `r.moveTo(x, y)` / `r.wait(s)` | cursor glide / pause |
| `r.scrollTo(y)` / `r.tour(px, steps, ms)` | smooth scroll / a calm tour down a page |
| `r.offCamera(fn)` | whatever fn takes is cut from the video; the screen jumps to its result |

## Context `ctx`

`ctx.go(path | url, { wait })` (retry, network idle, cookie banners), `ctx.show(html)` (a card),
`ctx.cards.*` (`cover`, `chapter`, `benefits`, `recap`, `closing`, `logo`), `ctx.t`, `ctx.lang`,
`ctx.locale`, `ctx.secrets` (`.local.json`), `ctx.state` + `ctx.save()` (persisted between runs:
order numbers, ids created on camera), `ctx.signOut()` (cookies + storage), `ctx.loadSession(name)`,
`ctx.openOrg(alias)` (Lightning through the sf CLI), `ctx.signIn(name)` (a sign-in from `auth`: an authorised sf
alias, else the sfdx auth URL secret, else username + password; returns the origin), `ctx.api()` (REST/Tooling
calls with the browser's Salesforce session: `(await ctx.api()).call('/services/data/v66.0/query?q=…')`),
`ctx.visible(loc)`, `ctx.rehearsal`.

Cards: `chapter({ n: '02', title, text, who: { name: 'Jane', detail: 'Club member', initial: 'J' }, points: [...] })`,
`benefits({ eyebrow, title, items: [{ title, text }] })`, `recap({ eyebrow, title, groups: [['Store', ['…']], …] })`,
`closing({ title, subtitle })`, `logo({ which: 'partner' | 'brand' })` with `white: true`.

## Sessions that need a person

Local machines only (a Cloud run has nobody at the window). Account Manager, SSO, MFA: the user runs once `! node <engine>/save-session.mjs <name> <sign-in URL> --until=<regex>`
and signs in by hand in the visible window. Videos then start with `session: '<name>'`, or a scene calls
`ctx.loadSession('<name>')`. Sessions expire (hours to days): when a scene lands on a login page, ask again.
