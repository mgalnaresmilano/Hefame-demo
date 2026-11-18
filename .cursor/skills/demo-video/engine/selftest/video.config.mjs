/** Self-test of the engine: a two-scene video of a local page. Output in the system temp folder. */
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export default {
    brand: { name: 'Acme Outfitters', accent: '#0b5cd5', ink: '#0f172a', tint: '#e8f0fb' },
    systems: { store: { label: 'Acme · Storefront', color: '#34d399' }, card: { label: 'Acme Outfitters', color: '#94a3b8' } },
    baseUrl: new URL('./page.html', import.meta.url).href.replace(/page\.html$/, ''),
    outDir: process.env.DEMO_VIDEO_OUT || join(tmpdir(), 'demo-video-selftest'),
    videos: {
        en: { scenes: './scenes.mjs', lang: 'en', locale: 'en-GB', voice: { name: 'en-US-AndrewNeural' }, output: 'selftest-en' },
        es: { scenes: './scenes.mjs', lang: 'es', locale: 'es-ES', voice: { name: 'es-ES-AlvaroNeural' }, output: 'selftest-es' },
    },
};
