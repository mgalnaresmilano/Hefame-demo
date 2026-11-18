#!/usr/bin/env node
/**
 * Saves a signed-in browser session for videos that cannot sign in by script (Account Manager, MFA, SSO):
 *   node save-session.mjs <name> <sign-in URL> [--until=<regex of the URL once signed in>]
 * A VISIBLE browser opens; the person signs in by hand. The session is saved every few seconds and when
 * the URL matches --until (or when the window is closed). Stored in ~/.demo-video/sessions/<name>.json
 * (folder 0700, file 0600), outside any repository; a video uses it with `session: '<name>'` or
 * ctx.loadSession('<name>'). Local machines only: a Cloud run has no person at the window.
 * The user runs this themself (it needs their hands), e.g. `! node …/save-session.mjs bm https://…`.
 */
import { chmodSync, existsSync } from 'node:fs';
import { playwright, sessionFile } from './tools.mjs';

const [name, url] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const until = process.argv.find((a) => a.startsWith('--until='))?.slice(8);
if (!name || !url) { console.error('Usage: save-session.mjs <name> <url> [--until=<regex>]'); process.exit(2); }
const file = sessionFile(name);
const { chromium } = playwright();
const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({ viewport: { width: 1400, height: 860 } });
const page = await context.newPage();
await page.goto(url);
console.log(`Sign in in the window that just opened. Saving to ${file}…`);
const save = () => context.storageState({ path: file }).then(() => existsSync(file) && chmodSync(file, 0o600)).catch(() => {});
const timer = setInterval(save, 3000);
let done = false;
if (until) {
    page.waitForURL(new RegExp(until), { timeout: 15 * 60 * 1000 }).then(async () => {
        await page.waitForTimeout(4000);
        await save();
        done = true;
        await browser.close();
    }).catch(() => {});
}
await new Promise((r) => browser.on('disconnected', r));
clearInterval(timer);
console.log(done ? `✓ Session «${name}» saved.` : `Window closed: last saved state of «${name}» kept in ${file}.`);
