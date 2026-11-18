#!/usr/bin/env node
/**
 * Finds what to aim at before writing a scene: opens a page the way the recorder would and prints its
 * accessibility tree (roles and names, what getByRole needs), plus a screenshot.
 *   node probe.mjs <url | /path> [--auth=<sign-in in video.config.mjs>] [--session=<name>] [--org=<sf alias>]
 *                  [--locale=es-ES] [--scope=<css>] [--frame=<css of an iframe>] [--max=150] [--wait=3000]
 *                  [--shot=out/probe.png]
 * --auth / --org sign in first (then <url> may be a /lightning/… path). Run it from the project folder.
 * Output is capped (--max lines) so it never floods the conversation; the screenshot goes to out/ (gitignored),
 * with the project's privacy blur applied. The tree can hold customer data: keep --max low and --scope narrow.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { signIn } from './login.mjs';
import { SCALE, VIEWPORT, pageScript } from './recorder.mjs';
import { frontdoor, playwright, sessionFile } from './tools.mjs';

const opt = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=') ?? d;
let url = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!url) { console.error('Usage: probe.mjs <url> [--auth=] [--session=] [--org=] [--scope=] [--frame=] [--max=]'); process.exit(2); }
const configPath = join(process.cwd(), 'video.config.mjs');
const config = existsSync(configPath) ? (await import(pathToFileURL(configPath).href)).default : {};
const { chromium } = playwright();
const browser = await chromium.launch();
const session = opt('session');
const state = session ? sessionFile(session) : null;
if (state && !existsSync(state)) { console.error(`No saved session ${session}`); process.exit(2); }
const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE, locale: opt('locale', 'en-US'), ...(state ? { storageState: state } : {}) });
await context.addInitScript(pageScript({ blur: config.privacy?.blur, accent: config.brand?.accent }));
const page = await context.newPage();
let origin;
try {
    if (opt('auth')) origin = await signIn(page, config.auth?.[opt('auth')]);
    else if (opt('org')) {
        await page.goto(frontdoor(opt('org')), { timeout: 120000 });
        await page.waitForURL(/lightning\//, { timeout: 120000 });
        origin = new URL(page.url()).origin;
    }
} catch (e) {
    console.error(`✗ sign-in: ${String(e.message).split('\n')[0]}`);
    await browser.close();
    process.exit(1);
}
if (url.startsWith('/')) url = (origin || config.baseUrl || '') + url;
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForLoadState('networkidle', { timeout: 25000 }).catch(() => {});
await page.waitForTimeout(Number(opt('wait', 3000)));
const root = opt('frame') ? page.frameLocator(opt('frame')).locator(opt('scope', 'body')) : page.locator(opt('scope', 'body'));
const tree = await root.first().ariaSnapshot().catch((e) => `(no snapshot: ${e.message.split('\n')[0]})`);
const lines = tree.split('\n');
const max = Number(opt('max', 150));
console.log(`Path ${new URL(page.url()).pathname}\nTitle ${await page.title()}\nIframes: ${(await page.locator('iframe').count())}`);
console.log(lines.slice(0, max).join('\n'));
if (lines.length > max) console.log(`… ${lines.length - max} more lines (narrow with --scope or raise --max)`);
const shot = resolve(opt('shot', join(config.outDir || 'out', 'probe.png')));
mkdirSync(dirname(shot), { recursive: true });
await page.screenshot({ path: shot });
console.log(`screenshot: ${shot}`);
await browser.close();
