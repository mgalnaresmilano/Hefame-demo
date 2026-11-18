/** Hefame · caso caros: igualar la oferta de la competencia sin regalar margen, en Revenue Cloud. */
export default {
    brand: {
        name: 'Hefame',
        logo: 'logo.svg',
        accent: '#b88a00',
        ink: '#1a1f24',
        tint: '#fdf6d8',
    },
    systems: {
        rlm: { label: 'Hefame · Revenue Cloud', color: '#38bdf8' },
        cfg: { label: 'Revenue Cloud · Configurador', color: '#a78bfa' },
        dro: { label: 'Revenue Cloud · Orquestación', color: '#34d399' },
        card: { label: 'Hefame', color: '#94a3b8' },
    },
    // Values come from environment variables / Cursor Runtime Secrets, never from this file
    auth: {
        hefame: {
            type: 'salesforce', alias: 'hefame', loginUrlEnv: 'HEFAME_LOGIN_URL',
            usernameEnv: 'HEFAME_USERNAME', passwordEnv: 'HEFAME_PASSWORD', sfdxAuthUrlEnv: 'HEFAME_SFDX_AUTH_URL',
        },
    },
    timezone: 'Europe/Madrid',
    privacy: { blur: ['[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+'] },
    pronunciation: {
        es: [
            [/Revenue Cloud/g, 'Révenyu Claud'],
            [/\bbundle\b/g, 'bándel'],
            [/Interapothek/g, 'Ínter apótec'],
            [/\bS951\b/g, 'ese nueve cinco uno'],
            [/\bSAP\b/g, 'sap'],
            [/€\/ud/g, ' euros por unidad'],
            [/€\/mes/g, ' euros al mes'],
            [/\bud\b/g, 'unidades'],
            [/\bPVA\b/g, 'pe uve a'],
            [/\bPVL\b/g, 'pe uve ele'],
        ],
    },
    music: [],
    deliverTo: '~/Desktop/Hefame videos',
    shareMaxMB: 95,
    videos: {
        'caros-es': {
            title: 'Hefame - Igualar sin regalar margen (ES)', scenes: './scenes/caros.mjs', lang: 'es',
            locale: 'es-ES', voice: { name: 'es-ES-AlvaroNeural', rate: '+0%' }, output: 'hefame-caros-es',
        },
    },
};
