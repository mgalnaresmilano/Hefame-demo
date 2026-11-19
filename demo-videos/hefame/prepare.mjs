/**
 * Off-camera data set-up for the Hefame video, by API, through the same sign-in as the recording
 * (sf alias locally; HEFAME_SFDX_AUTH_URL or user + password in Cursor Cloud). Never prints credentials.
 *   node prepare.mjs status   what the script depends on: stage, quotes, contracts, orders, assets
 *   node prepare.mjs approve  approve the case quote's pending approval work item, as the Manager would
 *   node prepare.mjs reset    Restart demo on every contract of the pharmacy, delete the case's quotes,
 *                             case opportunity back to Proposal/Quote (as Restart demo leaves it). Idempotent. Run before every take that
 *                             spends data (propuesta, configurador, firma) and after the last one.
 */
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import config from './video.config.mjs';

const repoEngine = new URL('../../.cursor/skills/demo-video/engine/', import.meta.url);
const ENGINE = existsSync(repoEngine) ? repoEngine : pathToFileURL(join(homedir(), '.cursor/skills/demo-video/engine/'));
const { signIn, salesforceApiSession } = await import(new URL('login.mjs', ENGINE).href);
const { playwright } = await import(new URL('tools.mjs', ENGINE).href);

const API = '/services/data/v66.0';
const PHARMACY = 'Farmacia Santa Mónica';
const CASE_TYPE = 'Igualacion_Oferta';
const STAGE = 'Proposal/Quote';

async function connect() {
    const { chromium } = playwright();
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    const origin = await signIn(page, config.auth.hefame);
    const api = await salesforceApiSession(context, origin);
    const query = async (soql) => (await api.call(`${API}/query?q=${encodeURIComponent(soql)}`)).records;
    const apex = async (body) => {
        const r = await api.call(`${API}/tooling/executeAnonymous/?anonymousBody=${encodeURIComponent(body)}`);
        if (!r.compiled) throw new Error(`Apex does not compile: ${r.compileProblem}`);
        if (!r.success) throw new Error(`Apex failed: ${r.exceptionMessage}`);
    };
    const action = (name, inputs) => api.call(`${API}/actions/standard/${name}`, { method: 'POST', body: { inputs } });
    return { query, apex, action, close: () => browser.close() };
}

async function snapshot(org) {
    const [opp] = await org.query(`SELECT Id, StageName, AccountId FROM Opportunity WHERE Hefame_Tipo_Oportunidad__c = '${CASE_TYPE}' AND Account.Name = '${PHARMACY}' LIMIT 1`);
    if (!opp) throw new Error(`No case opportunity on ${PHARMACY}: load the hefame-demo-data plan first`);
    const quotes = await org.query(`SELECT Id, Name, Status FROM Quote WHERE OpportunityId = '${opp.Id}'`);
    const contracts = await org.query(`SELECT Id, ContractNumber, Status, Hefame_Estado_Post_Firma__c FROM Contract WHERE AccountId = '${opp.AccountId}'`);
    const orders = await org.query(`SELECT Id, OrderNumber, Status FROM Order WHERE AccountId = '${opp.AccountId}'`);
    const [{ expr0: assets }] = await org.query(`SELECT COUNT(Id) FROM Asset WHERE AccountId = '${opp.AccountId}'`);
    return { opp, quotes, contracts, orders, assets };
}

function print(s) {
    console.log(`opportunity  ${s.opp.Id} · ${s.opp.StageName}`);
    console.log(`quotes       ${s.quotes.length}${s.quotes.map((q) => `\n  ${q.Name} · ${q.Status}`).join('')}`);
    console.log(`contracts    ${s.contracts.length}${s.contracts.map((c) => `\n  ${c.ContractNumber} · ${c.Status} · ${c.Hefame_Estado_Post_Firma__c || '-'}`).join('')}`);
    console.log(`orders       ${s.orders.length}${s.orders.map((o) => `\n  ${o.OrderNumber} · ${o.Status}`).join('')}`);
    console.log(`assets       ${s.assets}`);
    const clean = !s.quotes.length && !s.contracts.length && !s.orders.length && !s.assets && s.opp.StageName === STAGE;
    console.log(clean ? '✓ ready for a take' : '⚠ not clean: node prepare.mjs reset');
}

const tasks = {
    async status(org) { print(await snapshot(org)); },
    async approve(org) {
        const { quotes } = await snapshot(org);
        if (!quotes.length) throw new Error('No quote on the case opportunity to approve');
        const ids = quotes.map((q) => `'${q.Id}'`).join(',');
        const items = await org.query(`SELECT Id, Status FROM ApprovalWorkItem WHERE RelatedRecordId IN (${ids}) AND Status = 'Assigned'`);
        if (!items.length) throw new Error('No assigned approval work item: send the quote to approval first');
        // The work item sits on the Manager queue, not on the demo user, so the approval admin decides it.
        for (const w of items) {
            await org.action('overrideApprovalWorkItem', [{ approvalWorkItemId: w.Id, approvalDecision: 'Approve', comments: 'Aprobado por el Manager' }]);
            console.log(`· approved work item ${w.Id}`);
        }
        for (let i = 0; i < 30; i++) {
            const after = await org.query(`SELECT Name, RLM_Approval_Status__c FROM Quote WHERE Id IN (${ids})`);
            if (after.every((q) => q.RLM_Approval_Status__c === 'Approved') || i === 29) {
                after.forEach((q) => console.log(`  ${q.Name} · ${q.RLM_Approval_Status__c || '-'}`));
                break;
            }
            await new Promise((r) => setTimeout(r, 2000));
        }
    },
    async reset(org) {
        let s = await snapshot(org);
        for (const c of s.contracts) {
            await org.apex(`HefameReinicioDemoService.reiniciar(Id.valueOf('${c.Id}'));`);
            console.log(`· Restart demo on contract ${c.ContractNumber}`);
        }
        await org.apex([
            `Opportunity o = [SELECT Id FROM Opportunity WHERE Id = '${s.opp.Id}'];`,
            'delete [SELECT Id FROM Quote WHERE OpportunityId = :o.Id];',
            `o.StageName = '${STAGE}';`,
            'update o;',
        ].join('\n'));
        s = await snapshot(org);
        print(s);
        if (s.orders.length || s.assets) throw new Error('Orders or assets remain on the pharmacy: check them in the org before recording');
    },
};

const task = process.argv[2] || 'status';
if (!tasks[task]) { console.error(`Tasks: ${Object.keys(tasks).join(', ')}`); process.exit(2); }
const org = await connect();
try { await tasks[task](org); } finally { await org.close(); }
