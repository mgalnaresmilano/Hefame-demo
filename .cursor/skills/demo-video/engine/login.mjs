/**
 * Signing in without a person: credentials come from environment variables (Cursor Cloud Runtime Secrets, or a
 * local shell) and are only ever typed into the browser or piped to the sf CLI, never printed, logged or put in a
 * command line. A project declares its sign-ins in `video.config.mjs`:
 *
 *   auth: {
 *     org: {
 *       type: 'salesforce',                 // or 'form' for any other site (then give `selectors` and `success`)
 *       alias: 'hefame',                    // sf CLI alias: used first when it is already authorised (local runs)
 *       loginUrlEnv: 'HEFAME_LOGIN_URL',    // My Domain URL, e.g. https://acme.my.salesforce.com
 *       usernameEnv: 'HEFAME_USERNAME',
 *       passwordEnv: 'HEFAME_PASSWORD',
 *       sfdxAuthUrlEnv: 'HEFAME_SFDX_AUTH_URL',   // optional; preferred in Cloud, where a password meets identity checks
 *     },
 *   }
 *
 * A scene then calls `await ctx.signIn('org')` in its `before`; it returns the origin it landed on.
 */
import { execFileSync } from 'node:child_process';
import { frontdoor, sfAuthorised } from './tools.mjs';

const env = (name) => (name && process.env[name] ? process.env[name] : '');

/** Where a Salesforce login ended up: a page we can work with, or a reason to stop. */
async function salesforceOutcome(page, timeout) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        const url = page.url();
        if (/\/lightning\/|\/one\/one\.app|\/home\/home\.jsp/.test(url)) return { ok: true };
        if (/\/_ui\/identity\/phone\//.test(url)) {
            // «Register your mobile phone»: skippable, it is not a verification
            const skip = page.getByRole('link', { name: /don.t want to register|no quiero registrar|remind me later|recordármelo más tarde/i });
            if (await skip.first().isVisible().catch(() => false)) { await skip.first().click(); continue; }
        }
        if (/identity\/verification|\/_ui\/identity\/|TotpVerify|EmailVerification|\/verification\//i.test(url) || await page.locator('#emc, input[name="emc"], #tc').first().isVisible().catch(() => false)) {
            return { ok: false, reason: 'verification' };
        }
        if (/ChangePassword|\/secur\/forgotpassword/i.test(url)) return { ok: false, reason: 'password-change' };
        const error = page.locator('#error, .loginError');
        if (await error.first().isVisible().catch(() => false)) return { ok: false, reason: 'rejected' };
        await page.waitForTimeout(500);
    }
    return { ok: false, reason: 'timeout' };
}

const REASONS = {
    verification: 'the org asked to verify the identity (code by e-mail or app). Give the run an sfdx auth URL secret (see the sfdxAuthUrlEnv of this sign-in), or make the org trust the sign-in IP (Setup → Network Access)',
    'password-change': 'the org asks to change the password: sign in once by hand, change it, and update the secret',
    rejected: 'the username or password was rejected (check the secrets; they were not printed)',
    timeout: 'the login page did not reach Lightning in time',
};

/** Username + password into the Salesforce login form of `loginUrl`. */
export async function salesforcePasswordLogin(page, { loginUrl, username, password, timeout = 120000 }) {
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
    if (/\/lightning\//.test(page.url())) return new URL(page.url()).origin;
    await page.locator('#username').fill(username);
    await page.locator('#password').fill(password);
    await Promise.all([page.waitForLoadState('domcontentloaded').catch(() => {}), page.locator('#Login').click()]);
    const r = await salesforceOutcome(page, timeout);
    if (!r.ok) {
        const e = new Error(`Salesforce sign-in stopped: ${REASONS[r.reason]}`);
        e.reason = r.reason;
        throw e;
    }
    if (!/\/lightning\//.test(page.url())) await page.goto(`${new URL(page.url()).origin}/lightning/page/home`, { timeout: 120000 });
    await page.waitForURL(/lightning\//, { timeout: 120000 });
    return new URL(page.url()).origin;
}

/** Any other site: fill the form given by selectors, submit, wait for `success` (a regex source matched on the URL). */
export async function formPasswordLogin(page, { loginUrl, username, password, selectors = {}, success, timeout = 120000 }) {
    const s = { username: 'input[type=email], input[name=username], #username', password: 'input[type=password]', submit: 'button[type=submit], input[type=submit]', ...selectors };
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.locator(s.username).first().fill(username);
    await page.locator(s.password).first().fill(password);
    await page.locator(s.submit).first().click();
    if (success) await page.waitForURL(new RegExp(success), { timeout });
    else await page.waitForLoadState('networkidle', { timeout }).catch(() => {});
    return new URL(page.url()).origin;
}

/** Authorises an sf CLI alias from an sfdx auth URL held in an environment variable, piped through stdin. */
export function sfLoginFromAuthUrl(alias, authUrl) {
    execFileSync('sf', ['org', 'login', 'sfdx-url', '--sfdx-url-stdin', '-', '--alias', alias, '--json'], {
        input: authUrl, stdio: ['pipe', 'ignore', 'ignore'], timeout: 120000,
    });
}

/**
 * Signs `page` in as declared in `auth`. Order: an sf CLI alias already authorised (local runs), an sfdx auth URL
 * secret (Cloud runs: no identity check, no e-mail code), then username + password. A Salesforce org challenges a
 * password sign-in from an untrusted IP with a fresh browser (code by e-mail), so in Cloud the password only works
 * when the org trusts the sign-in IP. Returns the origin. Throws with a reason, never with a credential.
 */
export async function signIn(page, auth, { openOrg } = {}) {
    if (!auth) throw new Error('No such sign-in in video.config.mjs `auth`');
    const viaAlias = async () => {
        const url = frontdoor(auth.alias);
        await page.goto(url, { timeout: 120000 });
        await page.waitForURL(/lightning\//, { timeout: 120000 });
        return new URL(page.url()).origin;
    };
    const open = () => (openOrg ? openOrg(auth.alias) : viaAlias());
    const cli = auth.type !== 'form' && auth.alias;
    if (cli && auth.preferCli !== false && sfAuthorised(auth.alias)) return open();
    const username = env(auth.usernameEnv);
    const password = env(auth.passwordEnv);
    const loginUrl = env(auth.loginUrlEnv) || auth.loginUrl;
    const authUrl = env(auth.sfdxAuthUrlEnv);
    if (cli && authUrl) {
        sfLoginFromAuthUrl(auth.alias, authUrl);
        return open();
    }
    if (username && password && loginUrl) {
        if (auth.type === 'form') return formPasswordLogin(page, { loginUrl, username, password, selectors: auth.selectors, success: auth.success });
        return salesforcePasswordLogin(page, { loginUrl, username, password });
    }
    const need = [auth.loginUrlEnv && !loginUrl && auth.loginUrlEnv, auth.usernameEnv && !username && auth.usernameEnv, auth.passwordEnv && !password && auth.passwordEnv].filter(Boolean);
    throw new Error(`Cannot sign in: missing environment variable(s) ${need.join(', ') || '(none declared)'}${auth.alias ? ` and sf alias «${auth.alias}» is not authorised` : ''}`);
}

/**
 * The API session of a browser signed in to Salesforce: the `sid` cookie of the My Domain host works as a Bearer
 * token for REST and Tooling calls (off-camera data set-up without a second credential). Kept in memory only.
 */
export async function salesforceApiSession(context, origin) {
    const host = new URL(origin).host.replace(/\.lightning\.force\.com$/, '.my.salesforce.com');
    let sid = (await context.cookies(`https://${host}`)).find((c) => c.name === 'sid')?.value;
    if (!sid) {
        const page = await context.newPage();
        await page.goto(`https://${host}/home/home.jsp`, { timeout: 120000 }).catch(() => {});
        await page.close();
        sid = (await context.cookies(`https://${host}`)).find((c) => c.name === 'sid')?.value;
    }
    if (!sid) throw new Error(`No API session for ${host}`);
    const instanceUrl = `https://${host}`;
    const call = async (path, { method = 'GET', body } = {}) => {
        const res = await fetch(instanceUrl + path, {
            method, headers: { Authorization: `Bearer ${sid}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
        });
        const text = await res.text();
        if (!res.ok) throw new Error(`${method} ${path.split('?')[0]} → ${res.status} ${text.slice(0, 300)}`);
        return text ? JSON.parse(text) : {};
    };
    return { instanceUrl, call };
}
