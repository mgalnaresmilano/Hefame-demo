#!/usr/bin/env node
/**
 * The reference recording of a cloned voice, from the person's own voice and with their consent.
 *   node prepare-voice.mjs <recording.m4a|wav|mp3> --name=<voice>      from a file (Voice Memos, QuickTime…)
 *   node prepare-voice.mjs --record=40 --name=<voice> [--mic=0]        records from the Mac's microphone
 * Cleans it (mono 24 kHz, rumble filter, light denoise, silence trimmed, loudness normalised), keeps the best
 * 20 s, and stores it in <home>/voices/<voice>.wav (0600). A voice is biometric data: it never goes to git,
 * the cloud or the project folder.
 */
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { durationOf, ff } from './recorder.mjs';
import { TOOLS, safeName } from './tools.mjs';

const opt = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=') ?? d;
const name = safeName(opt('name', ''), 'voice name');
let input = process.argv.slice(2).find((a) => !a.startsWith('--'));
mkdirSync(TOOLS.voices, { recursive: true });
chmodSync(TOOLS.voices, 0o700);
const raw = join(TOOLS.voices, `${name}.raw.wav`);
if (opt('record')) {
    const secs = Number(opt('record'));
    console.log(`Recording ${secs} s from microphone ${opt('mic', '0')}: read the text aloud, calmly, as in a demo…`);
    execFileSync(TOOLS.ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'avfoundation', '-i', `:${opt('mic', '0')}`, '-t', String(secs), '-ac', '1', raw], { stdio: 'inherit' });
    input = raw;
}
if (!input || !existsSync(resolve(input))) { console.error('Usage: prepare-voice.mjs <recording> --name=<voice>  |  --record=<s> --name=<voice>'); process.exit(2); }
const out = join(TOOLS.voices, `${name}.wav`);
const clean = 'highpass=f=80,afftdn=nf=-25,silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.6:stop_threshold=-45dB,loudnorm=I=-18:TP=-2:LRA=7';
ff(['-i', resolve(input), '-af', clean, '-ac', '1', '-ar', '24000', '-t', String(Number(opt('max', 20))), '-c:a', 'pcm_s16le', out]);
if (input === raw) rmSync(raw);
chmodSync(out, 0o600);
const secs = durationOf(out);
console.log(`✓ voice «${name}»: ${secs.toFixed(1)} s of clean speech → ${out}`);
if (secs < 8) console.log('⚠ under 8 s of speech: record again, longer, in a quiet room');
