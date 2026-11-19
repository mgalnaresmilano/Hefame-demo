/**
 * Figures written out in Spanish words. A cloned voice (Chatterbox) garbles digits — «4,58» comes out as «4,98»,
 * «240» as «80» — while it reads words faithfully. Runs after the pronunciation tables, which already turn
 * «4,58 €» into «4,58 euros», so here only the digits are left: thousands with a dot (1.929), decimals with a comma
 * (4,58), and a minus or plus sign glued to a figure.
 */
const UNITS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce',
    'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno',
    'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const TENS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const HUNDREDS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos',
    'ochocientos', 'novecientos'];

function below1000(n) {
    if (n === 100) return 'cien';
    const h = Math.floor(n / 100);
    const rest = n % 100;
    const tail = rest < 30 ? (rest ? UNITS[rest] : '') : TENS[Math.floor(rest / 10)] + (rest % 10 ? ` y ${UNITS[rest % 10]}` : '');
    return [HUNDREDS[h], tail].filter(Boolean).join(' ');
}

/** «uno» before a noun is «un» (veintiún mil, treinta y un millones); the figures here never need the feminine. */
const apocope = (words) => words.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');

export function integerEs(n) {
    if (n === 0) return 'cero';
    const parts = [];
    const millions = Math.floor(n / 1e6);
    const thousands = Math.floor((n % 1e6) / 1000);
    const rest = n % 1000;
    if (millions) parts.push(millions === 1 ? 'un millón' : `${apocope(integerEs(millions))} millones`);
    if (thousands) parts.push(thousands === 1 ? 'mil' : `${apocope(below1000(thousands))} mil`);
    if (rest) parts.push(below1000(rest));
    return parts.join(' ');
}

/** A leading zero is read digit by digit, as in prices: 0,08 → cero coma cero ocho; «0 con 08 euros» likewise. */
const digitsOrNumber = (d) => (d.length > 1 && d.startsWith('0') ? d.split('').map((c) => UNITS[Number(c)]).join(' ') : integerEs(Number(d)));

// The noun after a figure sets its gender: «doscientas unidades», «una farmacia», «un euro».
const FEMININE = /^(unidad|farmacia|especialidad|acci[oó]n|referencia|cl[aá]usula|opci[oó]n|l[ií]nea|hora|semana|oferta|contrapartida)/i;
const MASCULINE = /^(euro|a[nñ]o|mes|d[ií]a|mill[oó]n|producto|punto|pedido|almac[eé]n|minuto|segundo)/i;
const feminine = (words) => words.replace(/ientos\b/g, 'ientas').replace(/veintiuno$/, 'veintiuna').replace(/\buno$/, 'una');

export function spellNumbersEs(text) {
    return String(text)
        .replace(/(^|[\s(])[−-](?=\d)/g, '$1menos ')
        .replace(/(^|[\s(])\+(?=\d)/g, '$1más ')
        .replace(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g, (m, at, all) => {
            const [int, dec] = m.split(',');
            let words = int.includes('.') ? integerEs(Number(int.replace(/\./g, ''))) : digitsOrNumber(int);
            words = dec === undefined ? words : `${words} coma ${digitsOrNumber(dec)}`;
            const next = all.slice(at + m.length).replace(/^\s*(mil(lones)?\s+de\s+)?/, '');
            if (dec === undefined && FEMININE.test(next)) return feminine(words);
            if (dec === undefined && MASCULINE.test(next)) return apocope(words);
            return words;
        });
}
