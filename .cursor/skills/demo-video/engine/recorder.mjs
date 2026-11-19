/**
 * Demo video engine: records a real browser tab with a narrated voice, phrase by phrase.
 *
 * - Captures the page with the CDP screencast (JPEG, 1920×948 page + a 132 px subtitle band = 1920×1080).
 * - A scene is a list of phrases. A phrase's voice and its action start together; the next phrase starts
 *   when both have finished, so voice, subtitle and screen always stay in sync.
 * - `offCamera(fn)` cuts whatever fn takes (slow loads, sign-ins, data set-up) out of the video: the screen
 *   jumps to the result while the voice carries on.
 * - A visible cursor, click ripples and a highlight ring are injected into every page; e-mail addresses are
 *   blurred on screen.
 * - Subtitles and the "which system is this" label are HTML rendered to PNG and overlaid with ffmpeg.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spellNumbersEs } from './pronunciation/numbers-es.mjs';
import { ENGINE, TOOLS, safeName } from './tools.mjs';

const W = 1920;
const H = 1080;
/** The page fills the top; the subtitle band sits under it. */
export const PAGE_HEIGHT = 948;
export const BAND_HEIGHT = H - PAGE_HEIGHT;
/** Browser window: with deviceScaleFactor 1.2 it renders 1920×948 pixels, with desktop-sized text. */
export const VIEWPORT = { width: 1600, height: 790 };
export const SCALE = 1.2;
const FPS = 30;
const RATE = 48000;

export const ff = (args) => execFileSync(TOOLS.ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });

// ------------------------------------------------------------------------------------------ voice

/**
 * voice = { engine: 'edge' | 'say' | 'clone', name, rate, lang, pronunciation: [[RegExp, replacement], …] }
 * edge: Microsoft neural voices through edge-tts (rate like '+0%' or '-7%'); say: macOS voices (words per minute);
 * clone: a person's own voice, cloned locally (Chatterbox) from `<home>/voices/<name>.wav`, in `lang`
 * (`exaggeration`, `cfg`, `temperature`, `seed` tune it).
 */
export function voiceSettings({ engine = 'edge', name, rate, lang = 'en', pronunciation = [], ...tuning } = {}) {
    const v = {
        engine,
        name: name || (engine === 'say' ? 'Samantha' : 'en-US-AndrewNeural'),
        rate: rate || (engine === 'say' ? '178' : '+0%'),
        lang,
        pronunciation,
    };
    let salt = '';
    if (engine === 'clone') {
        v.reference = voiceReference(v.name);
        v.tuning = { seed: 7, ...tuning };
        salt = `${lang}|${createHash('sha1').update(readFileSync(v.reference)).digest('hex')}|${JSON.stringify(v.tuning)}`;
    }
    const read = (t) => pronunciation.reduce((s, [re, r]) => s.replace(re, r), String(t).replace(/[«»“”]/g, ''));
    // A cloned voice garbles digits but reads words faithfully; edge and say read figures well on their own.
    v.spoken = engine === 'clone' && lang.startsWith('es') ? (t) => spellNumbersEs(read(t)) : read;
    v.id = (t) => createHash('sha1').update(`${v.engine}|${v.name}|${v.rate}|${salt}|${v.spoken(t)}`).digest('hex').slice(0, 16);
    return v;
}

/** The reference recording of a cloned voice: local only, prepared by prepare-voice.mjs. */
export function voiceReference(name) {
    const file = join(TOOLS.voices, `${safeName(name, 'voice name')}.wav`);
    if (!existsSync(file)) throw new Error(`No recording for voice «${name}». Run: node <engine>/prepare-voice.mjs <recording> --name=${name}`);
    return file;
}

const trimSilence = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse';

/** Generates, once and cached, the voice of every phrase still missing. */
export function prepareVoices(texts, cache, v) {
    mkdirSync(cache, { recursive: true });
    const missing = [...new Set(texts)].filter((t) => !existsSync(join(cache, `${v.id(t)}.wav`)));
    if (!missing.length) return;
    console.log(`  voice: ${missing.length} phrase(s) with ${v.engine} · ${v.name}`);
    if (v.engine === 'say') {
        for (const t of missing) {
            const aiff = join(cache, `${v.id(t)}.aiff`);
            execFileSync('say', ['-v', v.name, '-r', String(v.rate), '-o', aiff, v.spoken(t)]);
            ff(['-i', aiff, '-af', trimSilence, '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', join(cache, `${v.id(t)}.wav`)]);
            rmSync(aiff);
        }
        return;
    }
    if (v.engine === 'clone') {
        if (!existsSync(TOOLS.clonePython)) throw new Error(`Voice clone not installed. Run: sh "${join(ENGINE, 'setup-clone.sh')}"`);
        const jobs = missing.map((t) => ({ text: v.spoken(t), raw: join(cache, `${v.id(t)}.raw.wav`), wav: join(cache, `${v.id(t)}.wav`) }));
        // A fresh process every few phrases (25 s to load the model): on Apple GPUs the model holds several GB
        // per phrase that emptying the cache does not return, so a long batch ends up crawling through swap.
        // Each batch also lands in the cache as it finishes, so an interrupted run loses at most one batch.
        const BATCH = 3;
        for (let i = 0; i < jobs.length; i += BATCH) {
            const batch = jobs.slice(i, i + BATCH);
            const json = join(cache, 'jobs.json');
            writeFileSync(json, JSON.stringify(batch.map((j) => ({ text: j.text, out: j.raw }))));
            execFileSync(TOOLS.clonePython, [TOOLS.ttsClone, v.reference, v.lang, json, JSON.stringify(v.tuning)], { stdio: ['ignore', 'ignore', 'inherit'] });
            for (const j of batch) {
                ff(['-i', j.raw, '-af', trimSilence, '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', j.wav]);
                rmSync(j.raw);
            }
            console.log(`  voice: ${Math.min(i + BATCH, jobs.length)}/${jobs.length}`);
        }
        return;
    }
    const jobs = missing.map((t) => ({ text: v.spoken(t), mp3: join(cache, `${v.id(t)}.mp3`), wav: join(cache, `${v.id(t)}.wav`) }));
    for (let i = 0; i < jobs.length; i += 6) {
        const batch = jobs.slice(i, i + 6);
        const json = join(cache, 'jobs.json');
        writeFileSync(json, JSON.stringify(batch.map((j) => ({ text: j.text, out: j.mp3 }))));
        execFileSync(TOOLS.python, [TOOLS.ttsEdge, v.name, v.rate, json], { stdio: ['ignore', 'ignore', 'inherit'] });
        for (const j of batch) {
            ff(['-i', j.mp3, '-af', trimSilence, '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', j.wav]);
            rmSync(j.mp3);
        }
    }
}

/** The audio of one phrase (generating it if missing): PCM s16 mono 48 kHz. */
export function phraseAudio(text, cache, v) {
    const wav = join(cache, `${v.id(text)}.wav`);
    if (!existsSync(wav)) prepareVoices([text], cache, v);
    const b = readFileSync(wav);
    const pcm = b.subarray(b.indexOf('data') + 8); // ffmpeg may write a LIST chunk before the data
    return { wav, pcm, duration: pcm.length / 2 / RATE };
}

function writeWav(path, pcm) {
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
    h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24);
    h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36);
    h.writeUInt32LE(pcm.length, 40);
    writeFileSync(path, Buffer.concat([h, pcm]));
}

// ------------------------------------------------------------------------------------------ cursor, ring, privacy

/**
 * Injected into every page: a cursor that follows the mouse, a ripple on click, a highlight ring, and a blur
 * over every text that matches one of `blur` (regex sources; by default any e-mail address) and over e-mail inputs.
 */
export const pageScript = ({ blur = ['[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+'], accent = '#0b5cd5' } = {}) => `(() => {
  if (window.__demo) return;
  const ACCENT = ${JSON.stringify(accent)};
  const BLUR = new RegExp('(' + ${JSON.stringify(blur.join('|'))} + ')');
  const css = \`
    #__demo-cursor{position:fixed;left:0;top:0;width:30px;height:30px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);transition:opacity .2s;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
    .__demo-ripple{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid \${ACCENT};opacity:.85;z-index:2147483646;pointer-events:none;animation:__demo-ripple .55s ease-out forwards}
    @keyframes __demo-ripple{from{transform:scale(.3);opacity:1}to{transform:scale(1.5);opacity:0}}
    .__demo-ring{position:absolute;border:4px solid \${ACCENT};border-radius:12px;z-index:2147483645;pointer-events:none;box-shadow:0 0 0 9999px rgba(15,23,42,.18),0 0 24px \${ACCENT}88;transition:opacity .35s;opacity:0}
    input[type=email]{color:transparent!important;text-shadow:0 0 9px rgba(20,30,40,.65)!important}
    input[type=email]::selection{color:transparent!important;background:transparent!important}
    .__demo-blur{filter:blur(6px)}
  \`;
  const mount = () => {
    if (document.getElementById('__demo-cursor')) return;
    const s = document.createElement('style'); s.textContent = css; document.documentElement.appendChild(s);
    const c = document.createElement('div'); c.id = '__demo-cursor';
    c.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2.5l15 8.6-6.6 1.6 3.9 7.2-2.9 1.6-3.9-7.3L4 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const p = window.__demoPos || { x: -100, y: -100 };
    c.style.transform = 'translate(' + (p.x - 3) + 'px,' + (p.y - 2) + 'px)';
    document.documentElement.appendChild(c);
  };
  window.__demo = {
    ring(r, ms) {
      const a = document.createElement('div'); a.className = '__demo-ring';
      Object.assign(a.style, { left: (r.x + scrollX - 8) + 'px', top: (r.y + scrollY - 8) + 'px', width: (r.w + 16) + 'px', height: (r.h + 16) + 'px' });
      document.documentElement.appendChild(a); requestAnimationFrame(() => (a.style.opacity = '1'));
      setTimeout(() => { a.style.opacity = '0'; setTimeout(() => a.remove(), 400); }, ms);
    },
    clearRings() {
      document.querySelectorAll('.__demo-ring').forEach((a) => { a.style.opacity = '0'; setTimeout(() => a.remove(), 400); });
    },
    hideCursor(v) { const c = document.getElementById('__demo-cursor'); if (c) c.style.opacity = v ? '0' : '1'; },
  };
  addEventListener('mousemove', (e) => { window.__demoPos = { x: e.clientX, y: e.clientY }; mount(); const c = document.getElementById('__demo-cursor'); c.style.transform = 'translate(' + (e.clientX - 3) + 'px,' + (e.clientY - 2) + 'px)'; }, true);
  addEventListener('mousedown', (e) => { const o = document.createElement('div'); o.className = '__demo-ripple'; o.style.left = e.clientX + 'px'; o.style.top = e.clientY + 'px'; document.documentElement.appendChild(o); setTimeout(() => o.remove(), 600); }, true);
  const blurText = (root) => {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const found = [];
    while (w.nextNode()) if (BLUR.test(w.currentNode.nodeValue) && !w.currentNode.parentElement?.closest('.__demo-blur,script,style')) found.push(w.currentNode);
    for (const n of found) {
      const f = document.createDocumentFragment();
      n.nodeValue.split(BLUR).forEach((t, i) => { if (i % 2) { const s = document.createElement('span'); s.className = '__demo-blur'; s.textContent = t; f.appendChild(s); } else if (t) f.appendChild(document.createTextNode(t)); });
      n.replaceWith(f);
    }
  };
  const watch = () => { mount(); blurText(document.body); new MutationObserver(() => blurText(document.body)).observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', watch); else watch();
})();`;

// ------------------------------------------------------------------------------------------ recorder

export class Recorder {
    constructor({ page, cdp, dir, cache, voice, rehearsal = null }) {
        Object.assign(this, { page, cdp, dir, cache, voice, rehearsal });
        this.mouse = { x: 960, y: 540 };
        this.last = null; // last frame received, even while off camera
        this.recording = false;
        this.n = 0;
        this.fallbacks = 0;
        cdp.on('Page.screencastFrame', async (f) => {
            cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
            const path = join(this.sceneDir || dir, `f${String(++this.n).padStart(6, '0')}.jpg`);
            writeFileSync(path, Buffer.from(f.data, 'base64'));
            this.last = path;
            if (this.recording) this.frames.push({ path, t: this.clock() });
        });
    }

    async startCapture() {
        await this.cdp.send('Page.stopScreencast').catch(() => {});
        await this.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: PAGE_HEIGHT, everyNthFrame: 1 });
    }

    /** Recording clock: seconds recorded in the current scene, not counting what was cut. */
    clock() {
        return (Date.now() - this.start - this.cut) / 1000;
    }

    /** Cuts out of the video whatever fn takes; the voice is not cut, it carries on afterwards. */
    async offCamera(fn) {
        const t0 = Date.now();
        const was = this.recording;
        this.recording = false;
        try {
            return await fn();
        } finally {
            await this.page.waitForTimeout(250);
            this.cut += Date.now() - t0;
            if (was) {
                if (this.last) this.frames.push({ path: this.last, t: this.clock() });
                this.recording = true;
            }
        }
    }

    async wait(seconds) {
        await this.page.waitForTimeout(seconds * 1000);
    }

    // ---------------------------------------------------------------- visible mouse and keyboard

    async moveTo(x, y, steps = 28) {
        await this.page.mouse.move(x, y, { steps });
        this.mouse = { x, y };
    }

    /** The element's box once smooth scrolling has settled (so the ring lands in place). */
    async box(loc) {
        const scroll = () => this.page.evaluate(() => [scrollX, scrollY]).catch(() => [0, 0]);
        const [sx, sy] = await scroll();
        const before = await loc.first().boundingBox({ timeout: 2000 }).catch(() => null);
        await loc.first().scrollIntoViewIfNeeded().catch(() => {});
        let b = await loc.first().boundingBox();
        // A ring is pinned to document coordinates, so it follows the window's scroll; but once an inner container
        // (a grid, a panel) scrolls, it would sit around the wrong content.
        const [ex, ey] = await scroll();
        if (before && b && (Math.abs(b.y - before.y + ey - sy) >= 1 || Math.abs(b.x - before.x + ex - sx) >= 1)) {
            await this.page.evaluate(() => window.__demo?.clearRings()).catch(() => {});
        }
        for (let i = 0; i < 20; i++) {
            await this.page.waitForTimeout(120);
            const c = await loc.first().boundingBox();
            if (b && c && Math.abs(c.y - b.y) < 1 && Math.abs(c.x - b.x) < 1) break;
            b = c;
        }
        if (!b) throw new Error(`No box for ${loc}`);
        return b;
    }

    /**
     * What a person would really press: a radio or checkbox hidden under its label (sr-only, 1 px) cannot take
     * Playwright's click, which then waits and falls back, and on screen the button seems not to answer.
     */
    async target(loc) {
        const el = loc.first();
        const hidden = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return r.width < 6 || r.height < 6; }).catch(() => false);
        if (!hidden) return loc;
        const label = el.locator('xpath=ancestor::label[1]');
        if (await label.count()) return label;
        const id = await el.getAttribute('id').catch(() => null);
        if (id) {
            const byId = this.page.locator(`label[for="${id}"]`);
            if (await byId.count()) return byId;
        }
        return loc;
    }

    async click(loc, { before = 0.35, after = 0.5 } = {}) {
        loc = await this.target(loc);
        const b = await this.box(loc);
        await this.moveTo(b.x + b.width / 2, b.y + b.height / 2);
        await this.wait(before);
        try {
            await loc.first().click({ timeout: 6000 });
        } catch {
            // Six seconds of dead time on screen: say so, so the scene gets fixed.
            this.fallbacks++;
            console.log(`  ⚠ fallback click (6 s lost on screen): ${String(loc).slice(0, 160)}`);
            const c = await this.box(loc);
            await this.moveTo(c.x + c.width / 2, c.y + c.height / 2, 4);
            await this.page.mouse.down();
            await this.page.mouse.up();
        }
        await this.wait(after);
    }

    /** Points the cursor at an element and draws a ring around it. */
    async point(loc, ms = 2600) {
        const b = await this.box(loc);
        await this.moveTo(b.x + Math.min(b.width - 6, 40), b.y + b.height / 2);
        await this.page.evaluate(([r, t]) => window.__demo?.ring(r, t), [{ x: b.x, y: b.y, w: b.width, h: b.height }, ms]);
    }

    /** Types like a person (visible keystrokes). */
    async type(loc, text, { delay = 45 } = {}) {
        await this.click(loc, { after: 0.15 });
        await loc.first().fill('').catch(() => {});
        await loc.first().pressSequentially(text, { delay });
    }

    /** Smooth scroll to y (px). */
    async scrollTo(y, ms = 900) {
        await this.page.evaluate(([top]) => window.scrollTo({ top, behavior: 'smooth' }), [y]);
        await this.page.waitForTimeout(ms);
    }

    /** Scrolls down by px, `steps` times, pausing ms between steps (a calm tour of a page). */
    async tour(px, steps = 3, ms = 1300) {
        for (let i = 0; i < steps; i++) {
            await this.page.evaluate(([d]) => window.scrollBy({ top: d, behavior: 'smooth' }), [px]);
            await this.page.waitForTimeout(ms);
        }
    }

    // ---------------------------------------------------------------- scenes

    /**
     * scene = { id, system, before?, after?, phrases: [{ say, do?, system?, gap? }], tail?, fade?, mobile?, white? }
     * `say` is a string, or a function read when the scene starts (after `before`), to voice what is on screen.
     * Records the scene and leaves `<dir>/<id>.mp4` with voice, subtitles and the system label.
     */
    async scene(e, subtitle) {
        if (this.rehearsal) return this.rehearse(e);
        const sceneDir = join(this.dir, e.id);
        rmSync(sceneDir, { recursive: true, force: true });
        mkdirSync(sceneDir, { recursive: true });
        this.sceneDir = sceneDir;
        this.frames = [];
        this.start = Date.now();
        this.cut = 0;
        if (e.before) await this.offCamera(() => e.before(this));
        // A phrase may be a function: it is read now, after `before`, so it can say what is on screen
        const texts = await this.offCamera(async () => {
            const t = [];
            for (const f of e.phrases) t.push(typeof f.say === 'function' ? String(await f.say()) : f.say);
            prepareVoices(t, this.cache, this.voice);
            return t;
        });
        const audios = texts.map((t) => phraseAudio(t, this.cache, this.voice));
        this.recording = true;
        if (this.last) this.frames.push({ path: this.last, t: this.clock() });
        const tracks = [];
        let system = e.system;
        await this.wait(0.4);
        for (let i = 0; i < e.phrases.length; i++) {
            const f = e.phrases[i];
            const t0 = this.clock();
            system = f.system ?? system;
            tracks.push({ t: t0, audio: audios[i], text: texts[i], system });
            const action = f.do ? f.do(this) : Promise.resolve();
            const end = t0 + audios[i].duration + (f.gap ?? 0.55);
            await action;
            const left = end - this.clock();
            if (left > 0) await this.wait(left);
        }
        await this.wait(e.tail ?? 0.6);
        const duration = this.clock();
        this.recording = false;
        if (e.after) await e.after(this);
        const out = join(this.dir, `${e.id}.mp4`);
        await compose({ dir: sceneDir, frames: this.frames, duration, tracks, out, subtitle, fade: e.fade ?? true, mobile: e.mobile, white: e.white });
        // Frames take gigabytes: gone as soon as the scene is assembled. The last one is kept apart (it opens the
        // next scene) and whatever arrives between scenes goes to a holding folder.
        const between = join(this.dir, '_between');
        rmSync(between, { recursive: true, force: true });
        mkdirSync(between, { recursive: true });
        if (this.last && existsSync(this.last)) {
            const copy = join(between, 'last.jpg');
            writeFileSync(copy, readFileSync(this.last));
            this.last = copy;
        }
        this.sceneDir = between;
        rmSync(sceneDir, { recursive: true, force: true });
        console.log(`  ✓ ${e.id} · ${duration.toFixed(1)} s`);
        return { out, duration };
    }

    /** Rehearsal: the actions without voice or recording, one screenshot per phrase (<rehearsal>/<id>-NN.png). */
    async rehearse(e) {
        mkdirSync(this.rehearsal, { recursive: true });
        this.start = Date.now(); this.cut = 0; this.frames = [];
        const t0 = Date.now();
        if (e.before) await e.before(this);
        console.log(`  before: ${((Date.now() - t0) / 1000).toFixed(0)} s (off camera)`);
        for (let i = 0; i < e.phrases.length; i++) {
            const f = e.phrases[i];
            const a0 = Date.now();
            this.cut = 0;
            if (f.do) await f.do(this);
            const secs = (Date.now() - a0 - this.cut) / 1000;
            await this.page.screenshot({ path: join(this.rehearsal, `${e.id}-${String(i + 1).padStart(2, '0')}.png`) });
            const say = typeof f.say === 'function' ? String(await f.say()) : f.say;
            console.log(`  ${String(i + 1).padStart(2, '0')} [${secs.toFixed(1)} s on camera] ${say.slice(0, 80)}`);
        }
        if (e.after) await e.after(this);
        console.log(`  ✓ ${e.id} (rehearsal, ${((Date.now() - t0) / 1000).toFixed(0)} s of actions)`);
        return null;
    }
}

// ------------------------------------------------------------------------------------------ assembly

async function compose({ dir, frames, duration, tracks, out, subtitle, fade = true, mobile = false, white = false }) {
    // Video: each frame lasts until the next one
    const list = [];
    const fs = frames.filter((f, i, a) => i === 0 || f.t >= a[i - 1].t);
    if (!fs.length) throw new Error('No frames captured (did the page ever render?)');
    fs.forEach((f, i) => {
        const end = i + 1 < fs.length ? fs[i + 1].t : duration;
        if (end - f.t <= 0) return;
        list.push(`file '${f.path}'`, `duration ${(end - f.t).toFixed(4)}`);
    });
    list.push(`file '${fs.at(-1).path}'`);
    writeFileSync(join(dir, 'video.txt'), list.join('\n'));

    // Audio: each phrase at its instant
    const total = Buffer.alloc(Math.ceil(duration * RATE) * 2);
    for (const p of tracks) {
        const off = Math.floor(p.t * RATE) * 2;
        p.audio.pcm.copy(total, off, 0, Math.max(0, Math.min(p.audio.pcm.length, total.length - off)));
    }
    writeWav(join(dir, 'voice.wav'), total);

    // Subtitles: one image per phrase
    const subs = [];
    for (let i = 0; i < tracks.length; i++) {
        const png = join(dir, `sub${i}.png`);
        await subtitle(png, tracks[i].text, tracks[i].system);
        const end = i + 1 < tracks.length ? tracks[i + 1].t : duration;
        subs.push({ png, from: tracks[i].t, to: end - 0.05 });
    }
    const inputs = ['-f', 'concat', '-safe', '0', '-i', join(dir, 'video.txt'), '-i', join(dir, 'voice.wav')];
    for (const s of subs) inputs.push('-i', s.png);
    let chain = mobile
        // Phone scenes: the phone screen centred over a light background
        ? `[0:v]scale=-2:${PAGE_HEIGHT - 40}:flags=lanczos,pad=${W}:${H}:(ow-iw)/2:20:color=0xe8edf3,fps=${FPS},format=yuv420p[v0]`
        : white
          // A full white card (a closing logo): centred, no dark band under it
          ? `[0:v]scale=${W}:${PAGE_HEIGHT}:flags=lanczos,pad=${W}:${H}:0:(oh-ih)/2:color=0xffffff,fps=${FPS},format=yuv420p[v0]`
          : `[0:v]scale=${W}:${PAGE_HEIGHT}:flags=lanczos,pad=${W}:${H}:0:0:color=0x0b1220,fps=${FPS},format=yuv420p[v0]`;
    if (!white) {
        subs.forEach((s, i) => {
            chain += `;[v${i}][${i + 2}:v]overlay=0:${PAGE_HEIGHT}:enable='between(t,${s.from.toFixed(3)},${s.to.toFixed(3)})'[v${i + 1}]`;
        });
    }
    let lastLabel = white ? 'v0' : `v${subs.length}`;
    if (fade) {
        chain += `;[${lastLabel}]fade=t=in:st=0:d=0.35,fade=t=out:st=${Math.max(0, duration - 0.35).toFixed(3)}:d=0.35[vf]`;
        lastLabel = 'vf';
    }
    chain += `;[1:a]afade=t=in:st=0:d=0.05,apad[a]`;
    ff([...inputs, '-filter_complex', chain, '-map', `[${lastLabel}]`, '-map', '[a]', '-t', duration.toFixed(3),
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(FPS),
        '-c:a', 'aac', '-b:a', '192k', '-ar', String(RATE), out]);
}

/** Joins the scenes and normalises loudness. */
export function concatScenes(clips, out, dir) {
    const list = join(dir, 'scenes.txt');
    writeFileSync(list, clips.map((c) => `file '${c}'`).join('\n'));
    const tmp = join(dir, 'joined.mp4');
    ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', tmp]);
    ff(['-i', tmp, '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', String(RATE), '-movflags', '+faststart', out]);
    rmSync(tmp);
}

// ------------------------------------------------------------------------------------------ music

/** Chains the tracks with crossfades, loops and trims them to the video's length. */
function musicBed(tracks, seconds, out) {
    const inputs = tracks.flatMap((p) => ['-i', p]);
    let chain = '';
    let lastLabel = '0:a';
    for (let i = 1; i < tracks.length; i++) {
        chain += `${i > 1 ? ';' : ''}[${lastLabel}][${i}:a]acrossfade=d=4:c1=tri:c2=tri[m${i}]`;
        lastLabel = `m${i}`;
    }
    const end = Math.max(0, seconds - 3.5).toFixed(2);
    chain += `${tracks.length > 1 ? ';' : ''}[${lastLabel}]aloop=loop=-1:size=2e9,atrim=0:${seconds.toFixed(2)},afade=t=in:st=0:d=1.5,afade=t=out:st=${end}:d=3.5,aresample=${RATE},aformat=channel_layouts=stereo[m]`;
    ff([...inputs, '-filter_complex', chain, '-map', '[m]', '-c:a', 'pcm_s16le', out]);
}

/** Voice + background music that ducks under the voice (sidechain compression). */
export function withMusic(video, tracks, out, dir, { level = 0.11 } = {}) {
    const d = durationOf(video);
    const bed = join(dir, 'music.wav');
    musicBed(tracks, d, bed);
    const voice = join(dir, 'voice-final.wav');
    const under = join(dir, 'under.wav');
    ff(['-i', video, '-vn', '-ac', '2', '-ar', String(RATE), '-c:a', 'pcm_s16le', voice]);
    ff(['-i', bed, '-i', voice, '-filter_complex', `[0:a]volume=${level}[f];[f][1:a]sidechaincompress=threshold=0.03:ratio=6:attack=60:release=500[a]`, '-map', '[a]', '-c:a', 'pcm_s16le', under]);
    ff(['-i', video, '-i', voice, '-i', under, '-filter_complex', '[1:a][2:a]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]',
        '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', String(RATE), '-movflags', '+faststart', out]);
    for (const f of [bed, voice, under]) rmSync(f, { force: true });
}

export function durationOf(video) {
    let txt = '';
    try { execFileSync(TOOLS.ffmpeg, ['-hide_banner', '-i', video], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { txt = String(e.stderr); }
    const m = txt.match(/Duration: (\d+):(\d+):([\d.]+)/);
    if (!m) throw new Error(`Cannot read the duration of ${video}`);
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
