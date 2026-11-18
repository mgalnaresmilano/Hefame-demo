/** Demo video project. Fill in the brand, the systems shown and one entry per video (language / length). */
export default {
    brand: {
        name: 'Acme',
        logo: 'logo.svg',               // the customer's logo (SVG), in this folder
        // partnerLogo: 'salesforce.svg',
        accent: '#0b5cd5',
        ink: '#0f172a',
        tint: '#e8f0fb',
    },
    systems: {
        store: { label: 'Acme · B2C Commerce', color: '#34d399' },
        org: { label: 'Salesforce', color: '#38bdf8' },
        card: { label: 'Acme', color: '#94a3b8' },
    },
    // Unattended sign-ins (Cursor Cloud): values come from environment variables / Runtime Secrets, never from here
    // auth: { org: { type: 'salesforce', alias: 'myorg', loginUrlEnv: 'ACME_LOGIN_URL', usernameEnv: 'ACME_USERNAME',
    //                passwordEnv: 'ACME_PASSWORD', sfdxAuthUrlEnv: 'ACME_SFDX_AUTH_URL' } },
    baseUrl: 'https://www.example.com',
    timezone: 'Europe/Madrid',
    privacy: { blur: ['[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+'] },
    pronunciation: { es: [[/Acme/g, 'Ácmi']] },
    music: [],                           // e.g. ['track.mp3'] from ~/.demo-video/music
    deliverTo: '~/Desktop/Acme videos',
    videos: {
        'short-en': { title: 'Acme - Short (EN)', scenes: './scenes/short.mjs', lang: 'en', locale: 'en-GB', voice: { name: 'en-US-AndrewNeural' }, output: 'acme-short-en' },
        'short-es': { title: 'Acme - Corto (ES)', scenes: './scenes/short.mjs', lang: 'es', locale: 'es-ES', voice: { name: 'es-ES-AlvaroNeural' }, output: 'acme-short-es' },
    },
};
