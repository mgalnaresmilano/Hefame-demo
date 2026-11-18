/**
 * A Spanish voice (es-ES-AlvaroNeural, es-ES-ElviraNeural…) reading English product names: each one written the
 * way a Spanish speaker would say it in English. ✓ = approved by ear in real customer videos; the rest follow
 * the same style and should be checked with voice-samples.mjs before a long recording.
 * Order matters: longer names first.
 */
export const es = [
    [/Salesforce/g, 'Séilsfors'], // ✓
    [/B2C Commerce/g, 'Bi tu Si Cómers'], // ✓
    [/B2B Commerce/g, 'Bi tu Bi Cómers'],
    [/\bB2C\b/g, 'Bi tu Si'], // ✓
    [/\bB2B\b/g, 'Bi tu Bi'],
    [/Commerce Cloud/g, 'Cómers Claud'],
    [/\bCommerce\b/g, 'Cómers'], // ✓
    [/Storefront Next/g, 'Stórfront Next'], // ✓
    [/\bstorefront\b/gi, 'stórfront'], // ✓
    [/Managed Runtime/g, 'Mánashd Rántaim'], // ✓
    [/Page Designer/g, 'Péish Disáiner'], // ✓
    [/Business Manager/g, 'Bísnes Mánayer'], // ✓
    [/Omnichannel Inventory/g, 'Omnichánel Ínventori'], // ✓
    [/\bOCI\b/g, 'ou si ai'], // ✓
    [/Order Management/g, 'Órder Mánashment'],
    [/\bOMS\b/g, 'ou em es'],
    [/Agentforce/g, 'Éyentfors'], // ✓
    [/Loyalty Management/g, 'Lóyalti Mánashment'], // ✓
    [/Prompt Builder/g, 'Prómpt Bílder'], // ✓
    [/Data Cloud/g, 'Déita Claud'], // ✓
    [/Data 360/g, 'Déita trescientos sesenta'],
    [/Sales Cloud/g, 'Séils Claud'],
    [/Service Cloud/g, 'Sérvis Claud'],
    [/Marketing Cloud/g, 'Márketing Claud'],
    [/Experience Cloud/g, 'Ekspíriens Claud'],
    [/Einstein/g, 'Áinstain'], // ✓
    [/MuleSoft/g, 'Miúlsoft'],
    [/Tableau/g, 'Tabló'],
    [/Lightning/g, 'Láitning'],
    [/\bSlack\b/g, 'Slák'],
    [/\bRewards\b/g, 'Ri uórdts'], // ✓
    [/\bGold\b/g, 'Góuld'], // ✓
    [/Nutri-Score/g, 'Nutriescór'], // ✓
    [/\bmarketplace\b/gi, 'márketpleis'], // ✓
    [/\bcheckout\b/gi, 'chécaut'], // ✓
    [/\bonline\b/gi, 'onláin'], // ✓
    [/\bAPIs?\b/g, 'a pe ís'], // ✓
    [/\bIA\b/g, 'i a'], // ✓
    [/\bCRM\b/g, 'ce erre eme'],
    // Numbers and units, as a Spanish speaker reads them
    [/(\d+),(\d+) ?€/g, '$1 con $2 euros'], // ✓
    [/(\d+) ?€/g, '$1 euros'], // ✓
    [/(\d+) ?%/g, '$1 por ciento'], // ✓
    [/(\d+),(\d+) kg/g, '$1 con $2 kilos'], // ✓
    [/(\d+) kg\b/g, '$1 kilos'], // ✓
    [/€\/kg/g, 'euros el kilo'], // ✓
    [/(\d+) g\b/g, '$1 gramos'], // ✓
];
