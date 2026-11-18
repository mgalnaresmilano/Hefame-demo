/**
 * Off-camera data set-up: puts every persona in the state the script expects, by API. Run before each take
 * that spends data:  node prepare.mjs reset-jane | node prepare.mjs status
 * Credentials come from .local.json (never printed). Keep each task idempotent.
 */
import { readFileSync } from 'node:fs';

const secrets = JSON.parse(readFileSync(new URL('./.local.json', import.meta.url), 'utf8'));
const task = process.argv[2] || 'status';

const tasks = {
    async status() {
        console.log('personas:', Object.keys(secrets).join(', '));
        // e.g. print each persona's basket, points, last order, segment membership
    },
    async 'reset-jane'() {
        // e.g. empty her basket (SCAPI), restore her points (Loyalty API), clear her preferences
        throw new Error('reset-jane: write it for this environment');
    },
};

if (!tasks[task]) { console.error(`Tasks: ${Object.keys(tasks).join(', ')}`); process.exit(2); }
await tasks[task]();
