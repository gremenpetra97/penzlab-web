// Megosztási képek (1200x630) generálása a public/og/ mappába. Futtatás: node scripts/og_kepek.mjs
// Csak akkor kell újra futtatni, ha új kalkulátor vagy cím jön.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const font = (p) => 'data:font/woff2;base64,' + readFileSync(resolve(root, 'node_modules/@fontsource-variable', p)).toString('base64');
const sg = font('space-grotesk/files/space-grotesk-latin-wght-normal.woff2');
const sgx = font('space-grotesk/files/space-grotesk-latin-ext-wght-normal.woff2');
const logo = 'data:image/png;base64,' + readFileSync(resolve(root, 'public/img/logo-dark.png')).toString('base64');
const cards = [
  ['penzlab', 'Pénzügyek 20-asoknak', 'Amit az iskolában nem mondtak el', 'Kalkulátorok · Bot-labor · Részvényszűrő'],
  ['kalkulatorok', 'Ingyenes kalkulátorok', 'Számold ki, mielőtt eldöntöd', 'Nettó bér · Költségvetés · Infláció · Reálbér · Hozam'],
  ['netto-ber-kalkulator', 'Nettó bér kalkulátor 2026', 'Bruttóból nettó, 25 év alatti SZJA-mentességgel', '700 000 Ft bruttó → 570 500 Ft nettó'],
  ['koltsegvetes-kalkulator', 'Költségvetés kalkulátor', 'Így oszd fel a havi fizetésed', '50% · 25% · 15% · 10%'],
  ['inflacio-kalkulator', 'Infláció kalkulátor', 'Mennyit ér a pénzed évek múlva?', '1 000 000 Ft → 783 526 Ft (5 év, 5%)'],
  ['realber-kalkulator', 'Reálbér kalkulátor', 'Tényleg emelés volt a béremelés?', '+5% emelés − 5% infláció = 0%'],
  ['hozam-kalkulator', 'Hozam kalkulátor', 'Kamatos kamat havi megtakarítással', 'Havi 30 000 Ft · 10 év → 5,27 millió Ft'],
];
const html = ([, t, s, n]) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:SG;font-weight:300 700;src:url(${sg})}@font-face{font-family:SG;font-weight:300 700;src:url(${sgx});unicode-range:U+0100-024F}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#1e1a14;color:#ece3d8;font-family:SG;position:relative;overflow:hidden}
.g{position:absolute;inset:0;background-image:linear-gradient(rgba(159,196,138,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(159,196,138,.07) 1px,transparent 1px);background-size:48px 48px}
.r{position:absolute;inset:0;background:radial-gradient(ellipse at 85% 10%,rgba(159,196,138,.22),transparent 55%),radial-gradient(ellipse at 0% 100%,rgba(224,122,95,.16),transparent 55%)}
.w{position:absolute;inset:64px 72px;display:flex;flex-direction:column}
.b{display:flex;align-items:center;gap:16px;font:700 34px SG}.b img{width:64px}
h1{font:700 76px/1.02 SG;letter-spacing:-.02em;margin-top:auto;color:#ece3d8}
h2{font:500 36px/1.25 SG;color:#c9a28a;margin-top:18px}
p{margin-top:34px;font:700 32px SG;color:#9fc48a;text-shadow:0 0 22px rgba(159,196,138,.55)}
.u{position:absolute;right:72px;top:76px;font:600 26px SG;color:#b6a593}
</style></head><body><div class="g"></div><div class="r"></div><div class="w"><div class="b"><img src="${logo}">Pénzlab</div><h1>${t}</h1><h2>${s}</h2><p>${n}</p></div><div class="u">penzlab.hu</div></body></html>`;
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of cards) {
  await pg.setContent(html(c)); await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: resolve(root, `public/og/${c[0]}.png`) });
}
await b.close();
console.log('ok', cards.length);
