#!/usr/bin/env node
/**
 * Re-voices phrases of scenes already recorded, without recording again (for scenes whose real action cannot be
 * repeated: an order placed, a record created, a «before» state that is gone). Run it from the project folder:
 *
 *   node <engine>/redub.mjs --video=<name> redub.json
 *
 * redub.json = { "<scene id>": [{ "from": 33.84, "to": 42.27, "say": "new phrase", "system": "org" }, …] }
 * Inside [from, to] the original voice is muted, the new phrase is voiced from `from`, and a new subtitle band
 * covers the old one (the band is opaque). The new phrase must fit: it is checked against the slot. Find the
 * slots with: ffmpeg -i out/<video>/<scene>.mp4 -af silencedetect=noise=-40dB:d=0.45 -vn -f null -
 * The original scene is kept in out/<video>/_original/. Then run --assemble.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeCards } from './cards.mjs';
import { builtinPronunciation } from './pronunciation/index.mjs';
import { BAND_HEIGHT, PAGE_HEIGHT, durationOf, ff, phraseAudio, voiceSettings } from './recorder.mjs';
import { checkTools, playwright, safeName } from './tools.mjs';

const PROJECT = process.cwd();
const value = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
const specPath = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!specPath) { console.error('Usage: redub.mjs --video=<name> redub.json'); process.exit(2); }
checkTools();
const config = (await import(pathToFileURL(join(PROJECT, 'video.config.mjs')).href)).default;
const names = Object.keys(config.videos);
const NAME = value('video') || (names.length === 1 ? names[0] : null);
if (!NAME || !config.videos[NAME]) { console.error(`Pick a video with --video=<name>: ${names.join(', ')}`); process.exit(2); }
safeName(NAME, 'video name');
const V = { lang: 'en', ...config.videos[NAME] };
const OUT = resolve(PROJECT, config.outDir || 'out', NAME);
const CACHE = resolve(PROJECT, config.outDir || 'out', '_voice');
const voice = voiceSettings({
    lang: V.lang,
    ...(V.voice || {}),
    pronunciation: [...(V.pronunciation || []), ...(config.pronunciation?.[V.lang] || []), ...(V.builtinPronunciation === false ? [] : builtinPronunciation(V.lang))],
});
const cards = makeCards(config.brand, config.systems, PROJECT);
const spec = JSON.parse(readFileSync(resolve(PROJECT, specPath), 'utf8'));

const { chromium } = playwright();
const browser = await chromium.launch();
const band = await (await browser.newContext({ viewport: { width: 1920, height: BAND_HEIGHT }, deviceScaleFactor: 1 })).newPage();
const keep = join(OUT, '_original');
mkdirSync(keep, { recursive: true });

for (const [scene, edits] of Object.entries(spec)) {
    const clip = join(OUT, `${safeName(scene, 'scene id')}.mp4`);
    if (!existsSync(clip)) throw new Error(`No recorded scene ${scene}`);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const source = join(keep, `${scene}-${stamp}.mp4`);
    copyFileSync(clip, source);
    const length = durationOf(source);
    const inputs = ['-i', source];
    let video = '[0:v]';
    let audio = '[0:a]';
    const chains = [];
    const voices = [];
    edits.forEach((e, i) => {
        const a = phraseAudio(e.say, CACHE, voice);
        const slot = e.to - e.from;
        if (a.duration > slot - 0.2) throw new Error(`${scene}: «${e.say.slice(0, 50)}…» lasts ${a.duration.toFixed(2)} s, the slot only ${slot.toFixed(2)} s`);
        e.audio = a;
        e.png = join(keep, `${scene}-band-${i}.png`);
        console.log(`  ${scene} ${e.from}–${e.to} s: ${a.duration.toFixed(2)} s · ${e.say.slice(0, 70)}`);
    });
    for (const e of edits) {
        await band.setContent(cards.band(e.say, e.system, BAND_HEIGHT));
        await band.screenshot({ path: e.png });
    }
    edits.forEach((e, i) => {
        const vin = 1 + i * 2;
        inputs.push('-i', e.png, '-i', e.audio.wav);
        const until = Math.min(e.to, length - 0.36) - 0.05;
        chains.push(`${video}[${vin}:v]overlay=0:${PAGE_HEIGHT}:enable='between(t,${e.from.toFixed(3)},${until.toFixed(3)})'[v${i}]`);
        video = `[v${i}]`;
        chains.push(`${audio}volume=0:enable='between(t,${e.from.toFixed(3)},${e.to.toFixed(3)})'[m${i}]`);
        audio = `[m${i}]`;
        const ms = Math.round(e.from * 1000);
        chains.push(`[${vin + 1}:a]adelay=${ms}|${ms},apad[n${i}]`);
        voices.push(`[n${i}]`);
    });
    chains.push(`${audio}${voices.join('')}amix=inputs=${voices.length + 1}:duration=first:normalize=0[a]`);
    ff([...inputs, '-filter_complex', chains.join(';'), '-map', video, '-map', '[a]', '-t', length.toFixed(3),
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', clip]);
    console.log(`✓ ${scene} re-voiced (original: ${source})`);
}
await browser.close();
console.log('\nNow: node <engine>/run.mjs --assemble (and update the phrases in the scene file, so a future take says the same).');
