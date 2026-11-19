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
        agent: { label: 'Agentforce · Agent Script', color: '#f5c400' },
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
            [/Agent Script/g, 'Éyent Script'],
            [/Agentforce Builder/g, 'Éyentfors Bílder'],
            [/Quoting Agent/g, 'Cuóting Éyent'],
            [/New Contract/g, 'Niú Cóntract'],
            [/\bRelated\b/g, 'Riléited'],
            [/\bManager\b/g, 'Mánayer'],
            [/DocuSign/g, 'Dócusain'],
            [/\bLWC\b/g, 'ele uve doble ce'],
            [/\bKPIs 360\b/g, 'kapeís trescientos sesenta'],
            [/Vitamina C\b/g, 'Vitamina ce'],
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
        // Spanish names read by an English voice
        en: [
            [/Hefame/g, 'Eh-fah-meh'],
            [/Cofares/g, 'Coh-fah-res'],
            [/Interapothek/g, 'Inter-apotek'],
            [/Farmacia Santa Mónica/g, 'Farmasia Santa Monica'],
            [/Murcia/g, 'Moorthia'],
            [/\bSAP\b/g, 'S A P'],
        ],
    },
    music: [],
    deliverTo: '~/Desktop/Hefame videos',
    shareMaxMB: 95,
    videos: {
        'caros-es': {
            title: 'Hefame - Igualar la oferta sin perder margen (ES)', scenes: './scenes/caros.mjs', lang: 'es',
            locale: 'es-ES', voice: { engine: 'clone', name: 'manuel' }, output: 'hefame-caros-es',
        },
        // The same org and screens (in Spanish), narrated in English with the same cloned voice
        'caros-en': {
            title: 'Hefame - Match the offer without losing margin (EN)', scenes: './scenes/caros.mjs', lang: 'en',
            locale: 'es-ES', voice: { engine: 'clone', name: 'manuel' }, output: 'hefame-caros-en',
        },
        // The English version with a stock neural voice
        'caros-en-std': {
            title: 'Hefame - Match the offer without losing margin (EN)', scenes: './scenes/caros.mjs', lang: 'en',
            locale: 'es-ES', voice: { name: 'en-US-AndrewNeural', rate: '+0%' }, output: 'hefame-caros-en',
        },
    },
};
