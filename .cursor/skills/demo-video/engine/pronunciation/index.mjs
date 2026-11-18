/**
 * Built-in pronunciation rules, applied after the project's own (so a project can override any of them).
 * Only what a voice in that language reads wrong. English voices read Salesforce names correctly: no table.
 */
import { es } from './es.mjs';

const TABLES = { es };

export const builtinPronunciation = (lang) => TABLES[String(lang).slice(0, 2)] || [];
