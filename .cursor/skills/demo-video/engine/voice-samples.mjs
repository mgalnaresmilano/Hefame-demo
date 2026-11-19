#!/usr/bin/env node
/**
 * Voice samples to check pronunciations by ear before a long recording.
 *   node voice-samples.mjs --voice=es-ES-AlvaroNeural --lang=es "Bienvenidos a Salesforce B2C Commerce" "Otra frase"
 *   node voice-samples.mjs --engine=clone --voice=<name> --lang=es "…"   (a cloned voice, see prepare-voice.mjs)
 * Leaves one mp3 per phrase in ./voice-samples (and prints what the voice was really given). Run from a project
 * folder, it applies that project's pronunciation rules first, as run.mjs does.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { builtinPronunciation } from './pronunciation/index.mjs';
import { ff, phraseAudio, prepareVoices, voiceSettings } from './recorder.mjs';
import { checkTools } from './tools.mjs';

const opt = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=') || d;
const phrases = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!phrases.length) { console.error('Usage: voice-samples.mjs --voice=<name> --lang=<es|en|…> [--rate=+0%] "phrase" …'); process.exit(2); }
checkTools();
const lang = opt('lang', 'en');
const configPath = join(process.cwd(), 'video.config.mjs');
const config = existsSync(configPath) ? (await import(pathToFileURL(configPath).href)).default : {};
const pronunciation = [...(config.pronunciation?.[lang] || []), ...builtinPronunciation(lang)];
const v = voiceSettings({ name: opt('voice'), rate: opt('rate'), engine: opt('engine', 'edge'), lang, pronunciation });
const dir = join(process.cwd(), 'voice-samples');
mkdirSync(dir, { recursive: true });
prepareVoices(phrases, join(dir, '.cache'), v);
phrases.forEach((p, i) => {
    const { wav, duration } = phraseAudio(p, join(dir, '.cache'), v);
    const mp3 = join(dir, `${String(i + 1).padStart(2, '0')}.mp3`);
    ff(['-i', wav, '-codec:a', 'libmp3lame', '-q:a', '3', mp3]);
    console.log(`${mp3} · ${duration.toFixed(1)} s · «${v.spoken(p)}»`);
});
