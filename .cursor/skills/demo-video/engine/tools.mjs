/**
 * Where the engine's tools live. Everything heavy (Playwright and its Chromium, ffmpeg, the edge-tts venv, saved
 * sessions, music) sits in the tool home, outside any repository: DEMO_VIDEO_HOME, by default ~/.demo-video
 * (setup.sh fills it with the versions pinned in toolchain/).
 */
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOME = process.env.DEMO_VIDEO_HOME || join(homedir(), '.demo-video');
export const ENGINE = fileURLToPath(new URL('.', import.meta.url));
// A sandboxed shell can export a browsers path of its own that holds nothing.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH || !existsSync(process.env.PLAYWRIGHT_BROWSERS_PATH)) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = join(HOME, 'browsers');
}

export const TOOLS = {
    home: HOME,
    ffmpeg: process.env.FFMPEG || join(HOME, 'node_modules/ffmpeg-static/ffmpeg'),
    python: process.env.DEMO_VIDEO_PYTHON || join(HOME, 'venv/bin/python'),
    ttsEdge: join(ENGINE, 'tts_edge.py'),
    clonePython: process.env.DEMO_VIDEO_CLONE_PYTHON || join(HOME, 'clone-venv/bin/python'),
    ttsClone: join(ENGINE, 'tts_clone.py'),
    voices: join(HOME, 'voices'),
    sessions: join(HOME, 'sessions'),
    music: join(HOME, 'music'),
};

/** Playwright from the tool home, always: a project's own copy could be another version or untrusted. */
export function playwright() {
    const base = join(HOME, 'package.json');
    try {
        if (existsSync(base)) return createRequire(base)('playwright');
    } catch {}
    throw new Error(`Playwright not found. Run: sh "${join(ENGINE, 'ensure.sh')}"`);
}

export function checkTools() {
    const missing = [];
    if (!existsSync(TOOLS.ffmpeg)) missing.push(`ffmpeg (${TOOLS.ffmpeg})`);
    if (!existsSync(TOOLS.python)) missing.push(`edge-tts venv (${TOOLS.python})`);
    if (missing.length) throw new Error(`Missing ${missing.join(', ')}. Run: sh "${join(ENGINE, 'ensure.sh')}"`);
}

/** Names that become file names (sessions, videos, scenes): no separators, no `..`, no control characters. */
export function safeName(name, what = 'name') {
    if (typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(name) || name.includes('..')) {
        throw new Error(`Invalid ${what} «${String(name).slice(0, 40)}»: use letters, digits, . _ -`);
    }
    return name;
}

/** The file of a saved session; the folder is private to the user (0700). */
export function sessionFile(name) {
    mkdirSync(TOOLS.sessions, { recursive: true, mode: 0o700 });
    chmodSync(TOOLS.sessions, 0o700);
    return join(TOOLS.sessions, `${safeName(name, 'session name')}.json`);
}

/**
 * A frontdoor URL into a Salesforce org authorised in the sf CLI. `sf org open` fails now and then on the network
 * («fetch failed»): it is retried, and then the URL is built from `sf org display` (instance + access token).
 * The URL is a credential: it is only handed to the browser, never printed or logged.
 */
export function frontdoor(alias) {
    const env = { ...process.env, SFDX_DISABLE_DNS_CHECK: 'true' };
    const sf = (args) => JSON.parse(execFileSync('sf', args, { env, stdio: ['ignore', 'pipe', 'ignore'] }).toString());
    let last;
    for (let i = 0; i < 4; i++) {
        try {
            const r = sf(['org', 'open', '-o', alias, '--url-only', '--json']);
            if (r.result?.url) return r.result.url;
            last = r.message;
        } catch (e) {
            last = e.stdout ? String(e.stdout).match(/"message":\s*"([^"]+)"/)?.[1] : e.message;
        }
        try {
            const d = sf(['org', 'display', '-o', alias, '--json']).result;
            if (d?.instanceUrl && d?.accessToken) return `${d.instanceUrl}/secur/frontdoor.jsp?sid=${encodeURIComponent(d.accessToken)}`;
        } catch {}
        execFileSync('sleep', [String(2 + i * 2)]);
    }
    throw new Error(`Cannot open org ${alias}: ${String(last).slice(0, 200)}`);
}

/** True when the sf CLI is installed and has a working authorisation for this alias (no output, no prompts). */
export function sfAuthorised(alias) {
    try {
        const r = JSON.parse(execFileSync('sf', ['org', 'display', '-o', alias, '--json'], {
            env: { ...process.env, SFDX_DISABLE_DNS_CHECK: 'true' }, stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000,
        }).toString());
        return r.status === 0 && r.result?.connectedStatus === 'Connected';
    } catch {
        return false;
    }
}
