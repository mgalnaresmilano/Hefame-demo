/**
 * Title cards (cover, chapter, benefits, recap, closing, logo) and the subtitle band, as HTML.
 * Cards are 1600 × 790 pages (rendered at scale 1.2 → 1920 × 948). Every colour, logo and font comes from the
 * project's `brand`, so the same cards serve any customer.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** An SVG file (path relative to the project) inlined, or '' if there is none. */
const svg = (dir, file) => {
    if (!file) return '';
    const p = resolve(dir, file);
    if (!existsSync(p)) throw new Error(`Logo not found: ${p}`);
    return readFileSync(p, 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<!DOCTYPE[^>]*>/i, '');
};

/**
 * brand = { name, logo: 'logo.svg', partnerLogo?: 'salesforce.svg', accent: '#0b5cd5', ink: '#0f172a',
 *           tint: '#e8f0fb', font?: "'Inter', sans-serif" }
 * systems = { store: { label: 'Acme · B2C Commerce', color: '#34d399' }, … } (the label under each subtitle)
 */
export function makeCards(brand = {}, systems = {}, projectDir = process.cwd()) {
    const B = {
        name: brand.name || 'Demo',
        accent: brand.accent || '#0b5cd5',
        ink: brand.ink || '#0f172a',
        tint: brand.tint || '#e8f0fb',
        font: brand.font || "-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Inter','Noto Sans',Arial,sans-serif",
        logo: svg(projectDir, brand.logo),
        partner: svg(projectDir, brand.partnerLogo),
    };
    const logo = B.logo || `<b style="font-size:30px;color:${B.accent}">${esc(B.name)}</b>`;
    const BASE = `
  *{box-sizing:border-box;margin:0}
  html,body{width:1600px;height:790px;overflow:hidden}
  body{font-family:${B.font};color:${B.ink};background:radial-gradient(1100px 650px at 88% 6%,${B.tint} 0,#fff 58%),#fff}
  .logo svg{height:44px;width:auto}
  .partner svg{height:46px;width:auto}
  .eyebrow{font-size:15px;letter-spacing:.16em;text-transform:uppercase;color:${B.accent};font-weight:700}
  .fade{animation:in .9s ease-out both}
  .d1{animation-delay:.25s}.d2{animation-delay:.5s}.d3{animation-delay:.75s}.d4{animation-delay:1s}.d5{animation-delay:1.25s}.d6{animation-delay:1.5s}.d7{animation-delay:1.75s}.d8{animation-delay:2s}
  @keyframes in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
  .chip{border:1px solid ${B.tint};background:#fff;border-radius:999px;padding:10px 20px;font-size:19px;color:${B.ink};font-weight:600;box-shadow:0 8px 20px -16px ${B.accent}}
  em{font-style:normal;color:${B.accent}}
`;
    // Static cards: the partner logo (e.g. Salesforce) top right and the brand top left; with no partner, the brand top right.
    const corners = B.partner
        ? `<div class="corner-l fade">${logo}</div><div class="corner-r fade">${B.partner}</div>`
        : `<div class="corner-r fade">${logo}</div>`;
    const CORNERS = `.corner-l{position:absolute;left:120px;top:56px}.corner-l svg{height:34px;width:auto}
  .corner-r{position:absolute;right:120px;top:52px}.corner-r svg{height:40px;width:auto}`;
    const page = (css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}${css}</style></head><body>${body}</body></html>`;

    const cards = {
        /** Opening card: eyebrow, title (with an accented `highlight` after it), subtitle and chips. */
        cover: ({ eyebrow = '', title, highlight = '', subtitle = '', chips = [] }) => page(`
  .wrap{padding:96px 120px;height:100%;display:flex;flex-direction:column;justify-content:space-between}
  .top{display:flex;justify-content:space-between;align-items:center}
  h1{font-size:78px;line-height:1.04;font-weight:800;letter-spacing:-.02em;max-width:1200px;margin-top:18px}
  p{font-size:28px;color:#475569;margin-top:26px;max-width:1100px;line-height:1.4}
  .chips{display:flex;gap:14px;flex-wrap:wrap}`,
        `<div class="wrap"><div class="top"><div class="logo fade">${logo}</div><div class="partner fade">${B.partner}</div></div>
  <div><div class="eyebrow fade d1">${esc(eyebrow)}</div><h1 class="fade d2">${esc(title)} <em>${esc(highlight)}</em></h1><p class="fade d3">${esc(subtitle)}</p></div>
  <div class="chips">${chips.map((c, i) => `<span class="chip fade d${i + 4}">${esc(c)}</span>`).join('')}</div></div>`),

        /** Chapter card: big number, title, text, who (persona) and up to ~6 points. */
        chapter: ({ n, title, text = '', who = null, points = [] }) => page(`
  .wrap{padding:0 120px;height:100%;display:grid;grid-template-columns:1.15fr 1fr;gap:80px;align-items:center}
  .num{font-size:130px;font-weight:800;color:${B.tint};line-height:1;letter-spacing:-.04em}
  h2{font-size:58px;font-weight:800;letter-spacing:-.015em;line-height:1.08;margin:6px 0 24px}
  p{font-size:25px;color:#475569;line-height:1.45}
  .who{display:flex;align-items:center;gap:16px;margin-top:34px}
  .who i{width:58px;height:58px;border-radius:50%;background:${B.accent};color:#fff;font-style:normal;font-size:26px;font-weight:700;display:flex;align-items:center;justify-content:center}
  .who b{font-size:22px;display:block}.who span{font-size:18px;color:#64748b}
  ul{list-style:none;padding:0;display:grid;gap:16px}
  li{font-size:23px;display:flex;gap:14px;line-height:1.35;background:#fff;border:1px solid ${B.tint};border-radius:16px;padding:16px 20px;box-shadow:0 14px 30px -24px ${B.accent}}
  li:before{content:'';flex:0 0 10px;height:10px;border-radius:50%;background:${B.accent};margin-top:11px}
  ${CORNERS}`,
        `${corners}<div class="wrap"><div>
    <div class="num fade">${esc(n)}</div><h2 class="fade d1">${esc(title)}</h2><p class="fade d2">${esc(text)}</p>
    ${who ? `<div class="who fade d3"><i>${esc(who.initial ?? who.name?.[0] ?? '')}</i><div><b>${esc(who.name)}</b><span>${esc(who.detail)}</span></div></div>` : ''}
  </div><ul>${points.map((p, i) => `<li class="fade d${i + 2}">${esc(p)}</li>`).join('')}</ul></div>`),

        /** Benefits card: a title and boxes { title, text }. */
        benefits: ({ eyebrow = '', title, items = [] }) => page(`
  .wrap{padding:130px 120px 60px;height:100%}
  h2{font-size:54px;font-weight:800;letter-spacing:-.015em;margin:14px 0 44px;max-width:1250px;line-height:1.1}
  .grid{display:grid;grid-template-columns:repeat(${Math.min(3, Math.max(1, items.length))},1fr);gap:22px}
  .box{background:#fff;border:1px solid ${B.tint};border-radius:20px;padding:26px 28px;box-shadow:0 18px 40px -30px ${B.accent}}
  .box b{display:block;font-size:25px;margin-bottom:10px;color:${B.accent}}.box span{font-size:20px;color:#475569;line-height:1.4}
  ${CORNERS}`,
        `${corners}<div class="wrap"><div class="eyebrow fade">${esc(eyebrow)}</div><h2 class="fade d1">${esc(title)}</h2>
  <div class="grid">${items.map((it, i) => `<div class="box fade d${i + 2}"><b>${esc(it.title)}</b><span>${esc(it.text)}</span></div>`).join('')}</div></div>`),

        /** Recap card: groups [title, [points]] side by side. */
        recap: ({ eyebrow = '', title, groups = [] }) => page(`
  .wrap{padding:130px 120px 60px;height:100%}
  h2{font-size:54px;font-weight:800;letter-spacing:-.015em;margin:14px 0 40px}
  .cols{display:grid;grid-template-columns:repeat(${Math.max(1, groups.length)},1fr);gap:26px}
  .col{background:#fff;border:1px solid ${B.tint};border-radius:20px;padding:26px 28px}
  .col b{display:block;font-size:24px;color:${B.accent};margin-bottom:14px}
  .col li{font-size:20px;color:#334155;line-height:1.5;margin-left:20px}
  ${CORNERS}`,
        `${corners}<div class="wrap"><div class="eyebrow fade">${esc(eyebrow)}</div><h2 class="fade d1">${esc(title)}</h2>
  <div class="cols">${groups.map(([g, pts], i) => `<div class="col fade d${i + 2}"><b>${esc(g)}</b><ul>${pts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('')}</div></div>`),

        /** Closing card: title, subtitle and the logos. */
        closing: ({ title, subtitle = '' }) => page(`
  .wrap{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:30px}
  h2{font-size:70px;font-weight:800;letter-spacing:-.02em;max-width:1250px;line-height:1.08}
  p{font-size:28px;color:#475569;max-width:1100px;line-height:1.4}
  .logos{display:flex;gap:48px;align-items:center;margin-top:26px}
  ${CORNERS}`,
        `${B.partner ? `<div class="corner-r fade">${B.partner}</div>` : ''}<div class="wrap"><h2 class="fade">${esc(title)}</h2><p class="fade d1">${esc(subtitle)}</p>
  <div class="logos fade d2"><span class="logo">${logo}</span></div></div>`),

        /** A white page with one big logo (use the scene option `white: true`, so no subtitle band). */
        logo: ({ which = 'partner' } = {}) => page(`
  body{background:#fff}.wrap{height:100%;display:flex;align-items:center;justify-content:center}.wrap svg{height:220px;width:auto}`,
        `<div class="wrap fade">${which === 'partner' && B.partner ? B.partner : logo}</div>`),
    };

    /** The subtitle band: system label (coloured dot) on the left, the phrase on the right. */
    const band = (text, system, height) => {
        const s = systems[system] || { label: B.name, color: '#94a3b8' };
        return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  html,body{width:1920px;height:${height}px;background:#0b1220;overflow:hidden}
  body{font-family:${B.font};display:flex;align-items:center;padding:0 60px;gap:34px;border-top:1px solid #1e293b}
  .sys{flex:0 0 260px;display:flex;align-items:center;gap:12px;color:#cbd5e1;font-size:17px;font-weight:600;line-height:1.3}
  .sys i{flex:0 0 12px;height:12px;border-radius:50%;background:${s.color};box-shadow:0 0 0 4px ${s.color}33}
  .txt{color:#fff;font-size:${String(text).length > 190 ? 26 : 29}px;line-height:1.34;font-weight:500}
</style></head><body><div class="sys"><i></i><span>${esc(s.label)}</span></div><div class="txt">${esc(text)}</div></body></html>`;
    };

    return { ...cards, band };
}
