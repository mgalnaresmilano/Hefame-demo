#!/usr/bin/env node
/**
 * Records a demo video project. Run it from the project folder (the one with video.config.mjs):
 *
 *   node <engine>/run.mjs --video=<name>                 record every scene, assemble, music version
 *   node <engine>/run.mjs --video=<name> --only=a,b      re-record only those scenes (no assembly)
 *   node <engine>/run.mjs --video=<name> --assemble      assemble the scenes already recorded
 *   node <engine>/run.mjs --video=<name> --rehearse [--only=a]   actions only, one PNG per phrase, no voice
 *   node <engine>/run.mjs --video=<name> --estimate      voice every phrase and print the expected length
 *   node <engine>/run.mjs --video=<name> --list          scenes and phrase counts
 *   node <engine>/run.mjs --video=<name> --deliver       copy the finished video (with music) to `deliverTo`, time-stamped
 *   node <engine>/run.mjs --video=<name> --deliver --share[=95]   …plus a copy that fits in that many MB (GitHub ≤ 100)
 *
 * DEMO_VIDEO_DELIVER_TO overrides `deliverTo` (Cloud runs deliver inside the workspace).
 * --video can be left out when the config has a single video.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeCards } from './cards.mjs';
import { salesforceApiSession, signIn } from './login.mjs';
import { builtinPronunciation } from './pronunciation/index.mjs';
import { BAND_HEIGHT, Recorder, SCALE, VIEWPORT, concatScenes, durationOf, ff, pageScript, phraseAudio, prepareVoices, voiceSettings, withMusic } from './recorder.mjs';
import { ENGINE, TOOLS, checkTools, frontdoor, playwright, safeName, sessionFile } from './tools.mjs';

const PROJECT = process.cwd();
const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`));
const value = (n) => arg(n)?.split('=').slice(1).join('=');
const configPath = join(PROJECT, 'video.config.mjs');
if (!existsSync(configPath)) {
    console.error(`No video.config.mjs in ${PROJECT}. Start from the skill's templates/project.`);
    process.exit(2);
}
const config = (await import(pathToFileURL(configPath).href)).default;
const names = Object.keys(config.videos || {});
const NAME = value('video') || (names.length === 1 || arg('list') ? names[0] : null);
if (!NAME || !config.videos[NAME]) {
    console.error(`Pick a video with --video=<name>: ${names.join(', ')}`);
    process.exit(2);
}
safeName(NAME, 'video name');
const V = { lang: 'en', locale: 'en-US', ...config.videos[NAME] };
if (V.output) safeName(V.output, 'output name');
const only = value('only')?.split(',').filter(Boolean);
const REHEARSE = Boolean(arg('rehearse'));
const ASSEMBLE = Boolean(arg('assemble'));
const OUT = resolve(PROJECT, config.outDir || 'out', NAME);
const OUTPUT = V.output || NAME;
mkdirSync(OUT, { recursive: true });
const CACHE = resolve(PROJECT, config.outDir || 'out', '_voice');

const voice = voiceSettings({
    lang: V.lang,
    ...(V.voice || {}),
    pronunciation: [...(V.pronunciation || []), ...(config.pronunciation?.[V.lang] || []), ...(V.builtinPronunciation === false ? [] : builtinPronunciation(V.lang))],
});
const cards = makeCards(config.brand, config.systems, PROJECT);
/** t({ es: '…', en: '…' }) → the text in this video's language (falls back to English, then to the first one). */
const t = (variants) => (typeof variants === 'string' ? variants : variants[V.lang] ?? variants.en ?? Object.values(variants)[0]);
const secretsPath = join(PROJECT, '.local.json');
const secrets = existsSync(secretsPath) ? JSON.parse(readFileSync(secretsPath, 'utf8')) : {};

const scenesModule = (await import(pathToFileURL(resolve(PROJECT, V.scenes)).href)).default;
const SCENES = typeof scenesModule === 'function' ? await scenesModule({ lang: V.lang, locale: V.locale, t, cards, secrets, video: NAME }) : scenesModule;
const ids = new Set();
for (const s of SCENES) {
    if (!s.id || ids.has(s.id)) throw new Error(`Scene ids must be unique and present: ${s.id}`);
    safeName(s.id, 'scene id');
    ids.add(s.id);
    if (!Array.isArray(s.phrases) || s.phrases.some((f) => !f.say || !['string', 'function'].includes(typeof f.say))) throw new Error(`Scene ${s.id}: every phrase needs say`);
}
const chosen = SCENES.filter((s) => !only || only.includes(s.id));
if (only) for (const o of only) if (!ids.has(o)) console.log(`  ? unknown scene ${o}`);

// ------------------------------------------------------------------------------------------ commands without a browser

if (arg('list')) {
    if (!value('video') && names.length > 1) console.log(`videos: ${names.join(', ')} (scenes of ${NAME}:)`);
    for (const s of SCENES) console.log(`${s.id.padEnd(28)} ${String(s.phrases.length).padStart(3)} phrases · ${s.system || ''}`);
    process.exit(0);
}

const stamp = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}-${p(d.getMonth() + 1)} ${p(d.getHours())}h${p(d.getMinutes())}`;
};
/**
 * What gets delivered: the version with music (voice + music under it). The voice-only file is kept in out/ as
 * the master the music is mixed onto; it is delivered only when there is no music, or with `deliverVoiceOnly: true`.
 */
const deliverables = () => {
    const voiceOnly = join(OUT, `${OUTPUT}.mp4`);
    const music = join(OUT, `${OUTPUT}-music.mp4`);
    if (config.deliverVoiceOnly) return [music, voiceOnly].filter(existsSync);
    return [existsSync(music) ? music : voiceOnly].filter(existsSync);
};

/**
 * A copy small enough to share where files are capped (GitHub: 100 MB per file): a plain copy when the master
 * already fits, otherwise two-pass H.264 at the bitrate that fits `maxMB`, never above the master's own bitrate,
 * audio kept at 160 kb/s. Returns the video kb/s, or 0 for a plain copy.
 */
const shareCopy = (src, dest, maxMB) => {
    const bytes = statSync(src).size;
    if (bytes <= maxMB * 1024 * 1024) { copyFileSync(src, dest); return 0; }
    checkTools();
    const secs = durationOf(src);
    const masterKbps = Math.floor((bytes * 8) / 1024 / secs) - 160;
    const kbps = Math.max(400, Math.min(8000, masterKbps, Math.floor(((maxMB * 8 * 1024) / secs) * 0.94 - 160)));
    const log = join(OUT, 'share-2pass');
    ff(['-i', src, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', process.platform === 'win32' ? 'NUL' : '/dev/null']);
    ff(['-i', src, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-pass', '2', '-passlogfile', log, '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', dest]);
    return kbps;
};

if (arg('deliver')) {
    const to = (process.env.DEMO_VIDEO_DELIVER_TO || config.deliverTo || '~/Desktop/Demo videos').replace(/^~/, homedir());
    mkdirSync(to, { recursive: true });
    const files = deliverables();
    if (!files.length) { console.error('Nothing assembled yet: run --assemble first'); process.exit(1); }
    const L = { voice: 'voice only', music: 'voice and music', share: 'share', ...(config.deliverLabels || {}) };
    const when = stamp();
    for (const f of files) {
        const label = files.length > 1 ? ` (${f.endsWith('-music.mp4') ? L.music : L.voice})` : '';
        const dest = join(to, `${V.title || OUTPUT}${label} ${when}.mp4`);
        copyFileSync(f, dest);
        console.log(`→ ${dest}`);
    }
    if (arg('share')) {
        const maxMB = Number(value('share')) || config.shareMaxMB || 95;
        const dest = join(to, `${V.title || OUTPUT} (${L.share}) ${when}.mp4`);
        const kbps = shareCopy(files[0], dest, maxMB);
        console.log(`→ ${dest} (≤ ${maxMB} MB, ${kbps ? `${kbps} kb/s` : 'already fits, copied as is'})`);
    }
    process.exit(0);
}

checkTools();

if (arg('estimate')) {
    prepareVoices(chosen.flatMap((s) => s.phrases.map((f) => f.say).filter((x) => typeof x === 'string')), CACHE, voice);
    let total = 0;
    for (const s of chosen) {
        const secs = s.phrases.reduce((a, f) => a + (typeof f.say === 'string' ? phraseAudio(f.say, CACHE, voice).duration : 6) + (f.gap ?? 0.55), 0.4 + (s.tail ?? 0.6));
        total += secs;
        console.log(`${s.id.padEnd(28)} ${secs.toFixed(0).padStart(4)} s`);
    }
    console.log(`≈ ${Math.floor(total / 60)} min ${Math.round(total % 60)} s of voice (actions that outlast their phrase add to it; dynamic phrases counted as 6 s)`);
    process.exit(0);
}

const assemble = (clips) => {
    if (!clips.length) throw new Error('Nothing recorded yet');
    const voiceOnly = join(OUT, `${OUTPUT}.mp4`);
    concatScenes(clips, voiceOnly, OUT);
    console.log(`\n→ ${voiceOnly}`);
    const tracks = (V.music ?? config.music ?? []).map((m) => (m.includes('/') ? resolve(PROJECT, m.replace(/^~/, homedir())) : join(TOOLS.music, m)));
    const missing = tracks.filter((m) => !existsSync(m));
    if (missing.length) console.log(`  (music skipped, not found: ${missing.join(', ')})`);
    else if (tracks.length) {
        const music = join(OUT, `${OUTPUT}-music.mp4`);
        withMusic(voiceOnly, tracks, music, OUT, { level: V.musicLevel ?? config.musicLevel ?? 0.11 });
        console.log(`→ ${music}`);
    }
};

if (ASSEMBLE) {
    const clips = SCENES.map((s) => join(OUT, `${s.id}.mp4`)).filter((c) => existsSync(c) || (console.log(`  · ${c}: not recorded`), false));
    assemble(clips);
    process.exit(0);
}

// ------------------------------------------------------------------------------------------ browser

const { chromium } = playwright();
const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.DEMO_VIDEO_CHROMIUM || undefined,
    args: ['--hide-scrollbars', '--font-render-hinting=none'],
});
if (V.session && !existsSync(sessionFile(V.session))) {
    console.error(`No saved session «${V.session}». Ask the user to run: node "${join(ENGINE, 'save-session.mjs')}" ${V.session} <sign-in URL>`);
    process.exit(2);
}
const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: SCALE,
    locale: V.locale,
    timezoneId: config.timezone || 'Europe/Madrid',
    permissions: [],
    ...(V.session ? { storageState: sessionFile(V.session) } : {}),
});
await context.addInitScript(pageScript({ blur: config.privacy?.blur, accent: config.brand?.accent }));
const page = await context.newPage();
page.setDefaultTimeout(config.timeout || 60000);
const cdp = await context.newCDPSession(page);

const bandContext = await browser.newContext({ viewport: { width: 1920, height: BAND_HEIGHT }, deviceScaleFactor: 1 });
const bandPage = await bandContext.newPage();
const subtitle = async (png, text, system) => {
    await bandPage.setContent(cards.band(text, system, BAND_HEIGHT));
    await bandPage.screenshot({ path: png });
};

const statePath = join(OUT, 'state.json');
const COOKIE_BUTTONS = /^(Accept|Accept all|Accept All Cookies|Allow all|I agree|Agree|OK|Aceptar|Aceptar todo|Aceptar todas|Aceptar cookies|Permitir todas|Acepto|Accepter|Tout accepter|Akzeptieren|Alle akzeptieren|Accetta|Accetta tutto|Aceitar)$/i;

const ctx = {
    page,
    context,
    lang: V.lang,
    locale: V.locale,
    base: V.baseUrl || config.baseUrl || '',
    secrets,
    rehearsal: REHEARSE,
    state: existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {},
    save() { writeFileSync(statePath, JSON.stringify(this.state, null, 1)); },
    t,
    cards,
    /** Opens base + path (or a full URL), retries once, waits for the network to calm down, accepts cookie banners. */
    async go(path = '/', { wait = 1200, top = true } = {}) {
        const url = /^https?:|^file:|^about:/.test(path) ? path : this.base + path;
        for (let i = 0; i < 2; i++) {
            try { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); break; } catch (e) { if (i) throw e; await page.waitForTimeout(4000); }
        }
        await page.waitForLoadState('networkidle', { timeout: 25000 }).catch(() => {});
        await this.acceptCookies();
        if (top) await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
        await page.waitForTimeout(wait);
    },
    async acceptCookies() {
        const sel = page.locator('#onetrust-accept-btn-handler, #truste-consent-button, button#accept-recommended-btn-handler')
            .or(page.getByRole('button', { name: COOKIE_BUTTONS }));
        if (await sel.first().isVisible().catch(() => false)) { await sel.first().click().catch(() => {}); await page.waitForTimeout(500); }
    },
    /** Shows a card (an HTML string from ctx.cards.*) as the page. */
    async show(html) {
        await page.setContent(html, { waitUntil: 'load' });
        await page.mouse.move(1560, 760, { steps: 2 });
    },
    /** Signs everyone out: cookies, localStorage and sessionStorage of the current origin. */
    async signOut() {
        await context.clearCookies();
        await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} }).catch(() => {});
    },
    /** Adds the cookies of a session saved with save-session.mjs (Business Manager, an org with MFA…). */
    async loadSession(name) {
        const f = sessionFile(name);
        if (!existsSync(f)) throw new Error(`No saved session «${name}» (save-session.mjs ${name} <url>)`);
        await context.addCookies(JSON.parse(readFileSync(f, 'utf8')).cookies);
    },
    /** Opens a Salesforce org already authorised in the sf CLI, straight into Lightning; returns its origin. */
    async openOrg(alias) {
        this._orgs ||= {};
        if (this._orgs[alias]) return this._orgs[alias];
        const url = frontdoor(alias);
        await page.goto(url, { timeout: 120000 });
        await page.waitForURL(/lightning\//, { timeout: 120000 });
        this._orgs[alias] = new URL(page.url()).origin;
        return this._orgs[alias];
    },
    /**
     * Signs in with a sign-in declared in the config's `auth` (credentials from environment variables, never
     * printed): an authorised sf alias, an sfdx auth URL secret or username + password. Returns the origin.
     */
    async signIn(name) {
        this._signedIn ||= {};
        if (this._signedIn[name]) return this._signedIn[name];
        this._signedIn[name] = await signIn(page, config.auth?.[name], { openOrg: (alias) => this.openOrg(alias) });
        return this._signedIn[name];
    },
    /** REST/Tooling calls with the browser's own Salesforce session (after signIn/openOrg): `await (await ctx.api()).call('/services/data/v66.0/…')`. */
    async api(origin = Object.values(this._signedIn || this._orgs || {})[0]) {
        if (!origin) throw new Error('ctx.api(): sign in first (ctx.signIn or ctx.openOrg)');
        return salesforceApiSession(context, origin);
    },
    /** Runs a Playwright check without failing: true when the locator is visible. */
    async visible(loc) {
        return loc.first().isVisible().catch(() => false);
    },
};

if (!REHEARSE) prepareVoices(chosen.flatMap((s) => s.phrases.map((f) => f.say).filter((x) => typeof x === 'string')), CACHE, voice);
const rec = new Recorder({ page, cdp, dir: OUT, cache: CACHE, voice, rehearsal: REHEARSE ? join(OUT, 'rehearsal') : null });
await page.goto('about:blank');
if (!REHEARSE) {
    await rec.startCapture();
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) rec.startCapture().catch(() => {}); });
}

const bind = (fn) => fn && ((r) => fn(r, ctx));
const clips = [];
const started = Date.now();
for (const s of SCENES) {
    const out = join(OUT, `${s.id}.mp4`);
    if (only && !only.includes(s.id)) {
        if (existsSync(out)) clips.push(out);
        continue;
    }
    console.log(`● ${s.id}`);
    try {
        const r = await rec.scene({ ...s, before: bind(s.before), after: bind(s.after), phrases: s.phrases.map((f) => ({ ...f, do: bind(f.do), say: typeof f.say === 'function' ? () => f.say(ctx) : f.say })) }, subtitle);
        if (r?.out) clips.push(r.out);
    } catch (err) {
        const png = join(OUT, `error-${s.id}.png`);
        await page.screenshot({ path: png }).catch(() => {});
        console.error(`✗ ${s.id}: ${String(err.message).split('\n')[0]} → ${png}`);
        await browser.close();
        process.exit(1);
    }
}
await browser.close();
console.log(`  (${((Date.now() - started) / 60000).toFixed(1)} min${rec.fallbacks ? `, ${rec.fallbacks} fallback click(s): fix those selectors` : ''})`);
if (!REHEARSE && !only) assemble(clips);
else if (!REHEARSE) console.log('\n(scenes re-recorded; run --assemble to rebuild the full video)');
