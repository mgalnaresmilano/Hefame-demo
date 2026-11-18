#!/usr/bin/env node
/**
 * A contact sheet to review a scene without watching it (and without loading a video into the conversation):
 *   node contact-sheet.mjs out/<video>/<scene>.mp4 [--every=3]      → <scene>-sheet.png, one frame every 3 s
 *   node contact-sheet.mjs out/<video>/rehearsal --scene=<id>       → rehearsal PNGs of that scene in one image
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ff, durationOf } from './recorder.mjs';

const src = process.argv[2];
const opt = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] || d;
if (!src) { console.error('Usage: contact-sheet.mjs <scene.mp4> [--every=3] | <rehearsal dir> --scene=<id>'); process.exit(2); }
if (src.endsWith('.mp4')) {
    const every = Number(opt('every', 3));
    const n = Math.max(1, Math.ceil(durationOf(src) / every));
    const cols = 4;
    const out = src.replace(/\.mp4$/, '-sheet.png');
    ff(['-i', src, '-vf', `fps=1/${every},scale=480:-1,tile=${cols}x${Math.ceil(n / cols)}:padding=6:color=white`, '-frames:v', '1', out]);
    console.log(out);
} else {
    const scene = opt('scene');
    const files = readdirSync(src).filter((f) => f.startsWith(`${scene}-`) && /-\d+\.png$/.test(f)).sort();
    if (!files.length) { console.error(`No rehearsal PNGs for ${scene} in ${src}`); process.exit(1); }
    const out = join(src, `sheet-${scene}.png`);
    const pattern = join(src, `${scene}-[0-9]*.png`).replace(/'/g, "\\'");
    ff(['-pattern_type', 'glob', '-i', pattern, '-vf', `scale=800:-1,tile=2x${Math.ceil(files.length / 2)}:padding=6:color=white`, '-frames:v', '1', out]);
    console.log(out);
}
