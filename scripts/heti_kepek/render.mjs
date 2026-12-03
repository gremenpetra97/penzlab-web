// Heti robot-reelsek képei (1080x1920, Pénzlab neon stílus) az adat.json-ból.
// Használat: node scripts/heti_kepek/render.mjs <adat.json> <kimeneti_mappa>
// Kritériumoszlop és vételi tanács soha nem kerül a képekre; a robotok csak „Kereskedő robot N” néven szerepelnek.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [, , DATA = 'heti_kepek/adat.json', OUT = 'heti_kepek/kepek'] = process.argv;
const D = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const LOGO = 'data:image/png;base64,' + fs.readFileSync(path.join(HERE, 'logo.png')).toString('base64');
const C = { bg: '#1E1A14', green: '#9FC48A', brick: '#E07A5F', sand: '#C9A28A', cream: '#F3E7DC', brown: '#43320A' };

const CSS = `*{box-sizing:border-box;margin:0;padding:0}html,body{width:100%;height:100%}
body{font-family:Inter,sans-serif;color:${C.cream};-webkit-font-smoothing:antialiased}
.screen{position:relative;width:100%;height:100%;overflow:hidden;background:${C.bg};
 background-image:radial-gradient(ellipse at 50% 45%,rgba(169,80,58,.13),transparent 60%),
 linear-gradient(rgba(255,255,255,.022) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.022) 1px,transparent 1px);
 background-size:100% 100%,48px 48px,48px 48px}
.label{color:${C.sand};font-weight:600;letter-spacing:.34em;text-transform:uppercase;font-size:30px}
.sub{color:${C.sand};font-size:30px;font-weight:400}
.g{color:${C.green};text-shadow:0 0 26px rgba(159,196,138,.55)}
.b{color:${C.brick};text-shadow:0 0 26px rgba(224,122,95,.55)}
.s{color:${C.sand}}.c{color:${C.cream}}
.big{font-weight:800;letter-spacing:-.02em;text-wrap:balance}
.card{border:2px solid rgba(159,196,138,.55);border-radius:28px;box-shadow:0 0 34px rgba(159,196,138,.16),inset 0 0 40px rgba(159,196,138,.04);background:rgba(255,255,255,.012)}
.card.br{border-color:rgba(224,122,95,.6);box-shadow:0 0 34px rgba(224,122,95,.18),inset 0 0 40px rgba(224,122,95,.04)}
.card.sd{border-color:rgba(201,162,138,.45);box-shadow:0 0 24px rgba(201,162,138,.1)}
.head{position:absolute;top:150px;left:0;right:0;text-align:center}
.gl{filter:drop-shadow(0 0 10px rgba(159,196,138,.7))}`;

const I = {
  robot: '<rect x="14" y="20" width="36" height="26" rx="6"/><path d="M32 20v-8"/><circle cx="32" cy="10" r="3"/><circle cx="25" cy="32" r="3.5"/><circle cx="39" cy="32" r="3.5"/><path d="M26 40h12M8 29v10M56 29v10M22 46v8M42 46v8"/>',
  screener: '<path d="M8 54h40"/><path d="M13 46V34M22 46V26M31 46V38"/><circle cx="42" cy="22" r="10"/><path d="M49 29l8 8"/>',
  warn: '<path d="M32 7 59 55H5z"/><path d="M32 24v15"/><path d="M32 47v0.5" stroke-width="5"/>',
};
const icon = (n, col = C.green, s = 64, sw = 3.2) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 10px ${col}aa)">${I[n]}</svg>`;
const logoBadge = s => `<div style="width:${s}px;height:${s}px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 50px rgba(159,196,138,.45)"><img src="${LOGO}" style="width:${s * 1.12}px;height:${s * 1.12}px"></div>`;
const center = (inner, gap = 50) => `<div style="position:absolute;left:70px;right:70px;top:260px;bottom:420px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:${gap}px">${inner}</div>`;
const foot = `<div style="position:absolute;bottom:210px;left:0;right:0;display:flex;justify-content:center">${logoBadge(150)}</div>`;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---- számformátum ----
const MINUS = '−', NB = ' ';
const grp = n => Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NB);
export const usd = n => (n < 0 ? MINUS : '') + '$' + grp(n);
export const susd = n => (n > 0 ? '+' : n < 0 ? MINUS : '') + '$' + grp(n);
export const pct = n => (n > 0 ? '+' : n < 0 ? MINUS : '') + Math.abs(n).toFixed(1).replace('.', ',') + '%';
const cls = n => (n > 0 ? 'g' : n < 0 ? 'b' : 's');
const NAP = ['V', 'H', 'K', 'Sze', 'Cs', 'P', 'Szo'];
const nap = z => { const d = new Date(String(z).slice(0, 10) + 'T12:00:00Z'); return isNaN(d) ? '' : NAP[d.getUTCDay()]; };

const jobs = [];
const PREFIX = process.argv.includes('--datum-elotag') ? `${D.het_vasarnap}_` : '';
const port = (file, body) => jobs.push({ file: PREFIX + file, html: `<div class="screen">${body}</div>` });

// ---- hook + záró (állandó) ----
const hook = (ic, lab, a, b) => center(`<div class="label" style="font-size:32px">${lab}</div>${icon(ic, C.green, 300, 2.6)}
  <div class="big g" style="font-size:92px;line-height:1.08">${a}</div><div class="big g" style="font-size:118px;line-height:1.02">${b}</div>`) + foot;
const zaro = (green, red) => center(`${icon('warn', C.green, 190, 2.8)}<div class="big g" style="font-size:72px;line-height:1.16">${green}</div>
  <div style="width:220px;height:3px;background:${C.brick};box-shadow:0 0 18px ${C.brick}"></div>
  <div class="b" style="font-size:44px;font-weight:600;line-height:1.35">${red}</div>`, 56) + foot;
if (D.robotok.length) port('ROBOT_00_hook.png', hook('robot', 'Heti robot-jelentés', 'Csináltam egy<br>kereskedő robotot.', 'Így teljesített<br>a héten:'));
if (D.robotok.length) port('ROBOT_99_zaro.png', zaro('A tőkeáttétes kereskedés nagy kockázattal jár: a veszteség is többszöröződik, akár a teljes befektetett pénzedet elveszítheted.',
  'Ez nem befektetési tanács. A múltbeli eredmény nem garancia a jövőre. Tájékozódj, mielőtt bármibe pénzt teszel!'));

// ---- robot képek ----
const head = (lab, title) => `<div class="head"><div class="label">${esc(lab)}</div><div class="big c" style="font-size:76px;margin-top:18px">${title}</div><div class="sub" style="margin-top:10px">${esc(D.idoszak)}</div></div>`;
const tile = (lab, val, c, sub = '') => `<div class="card ${c === 'b' ? 'br' : ''}" style="padding:44px 24px;text-align:center"><div class="sub" style="font-size:32px">${lab}</div><div class="big ${c}" style="font-size:${val.length > 7 ? 80 : 96}px;line-height:1.1;margin-top:10px;white-space:nowrap">${val}</div>${sub ? `<div class="sub" style="font-size:28px;margin-top:6px">${sub}</div>` : ''}</div>`;

export function curve(w, h, pts, line = C.green) {
  const ys = pts.length > 1 ? pts : [pts[0] ?? 0, pts[0] ?? 0];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max((hi - lo) * 0.15, Math.abs(hi) * 0.002, 1); lo -= pad; hi += pad;
  const x = i => 40 + i * (w - 80) / (ys.length - 1), y = v => h - 40 - (v - lo) / (hi - lo) * (h - 80);
  const p = ys.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const base = ys[0];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
   ${[0, 1, 2, 3].map(k => `<line x1="40" x2="${w - 40}" y1="${40 + k * (h - 80) / 3}" y2="${40 + k * (h - 80) / 3}" stroke="rgba(201,162,138,.15)" stroke-width="2"/>`).join('')}
   <line x1="40" x2="${w - 40}" y1="${y(base)}" y2="${y(base)}" stroke="${C.sand}" stroke-width="3" stroke-dasharray="10 10" opacity=".7"/>
   <text x="${w - 40}" y="${y(base) + (y(base) > h - 110 ? -18 : 44)}" text-anchor="end" fill="${C.sand}" font-size="30" font-family="Inter">hét eleje ${usd(base)}</text>
   <polygon points="${x(0)},${h - 40} ${p} ${x(ys.length - 1)},${h - 40}" fill="${line === C.green ? 'rgba(159,196,138,.10)' : 'rgba(224,122,95,.10)'}"/>
   <polyline points="${p}" fill="none" stroke="${line}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 10px ${line}bb)"/>
   ${ys.length <= 40 ? ys.map((v, i) => i ? `<circle cx="${x(i)}" cy="${y(v)}" r="10" fill="${C.bg}" stroke="${v >= ys[i - 1] ? C.green : C.brick}" stroke-width="5"/>` : '').join('') : ''}</svg>`;
}

D.robotok.forEach((r, idx) => {
  const n = (String(r.nev).match(/\d+/) || [idx + 1])[0], pre = `ROBOT${n}`, k = r.kotesek;
  port(`${pre}_01_osszesito.png`, head(r.nev, 'A hét számokban') + `<div style="position:absolute;left:70px;right:70px;top:560px;display:grid;grid-template-columns:1fr 1fr;gap:40px">
    ${tile('Lezárt kötés', String(k.length), 'c')}${tile('Nyerő kötés', `${r.nyero}/${k.length}`, k.length ? 'g' : 's')}
    ${tile('Heti eredmény', pct(r.heti_pct), cls(r.heti_pct), susd(r.heti_usd))}${tile('Számlaérték', usd(r.het_vegi), 'c', `indulás: ${usd(r.indulo)}`)}</div>
    <div style="position:absolute;left:0;right:0;top:1250px;text-align:center" class="sub">Indulás óta: <span class="big ${cls(r.indulas_ota_pct)}" style="font-size:44px">${pct(r.indulas_ota_pct)}</span></div>`);
  const shown = k.slice(-8), more = k.length - shown.length;
  port(`${pre}_02_kotesek.png`, head(r.nev, 'A heti kötések') + (k.length ? `<div class="card" style="position:absolute;left:60px;right:60px;top:560px;padding:20px 40px">
    ${shown.map((t, i) => `<div style="display:grid;grid-template-columns:90px 1fr 120px 200px;align-items:center;padding:24px 0;${i ? 'border-top:1px solid rgba(201,162,138,.18)' : ''};font-size:38px">
     <div class="s" style="font-weight:700">${nap(t.zaras)}</div><div class="c" style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.instrumentum)}</div><div class="s">${esc(t.irany)}</div><div class="big ${cls(t.eredmeny)}" style="text-align:right;font-size:44px">${susd(t.eredmeny)}</div></div>`).join('')}
    ${more > 0 ? `<div class="sub" style="text-align:center;padding:18px 0 6px">+ ${more} korábbi kötés a héten</div>` : ''}</div>`
    : center(`<div class="big s" style="font-size:64px">Ezen a héten nem zárt kötést.</div><div class="sub" style="font-size:38px">A robot akkor lép, ha a szabályai szerint jó a helyzet.</div>`)));
  port(`${pre}_03_szamlaertek_gorbe.png`, head(r.nev, 'Számlaérték a héten') + `<div style="position:absolute;left:40px;top:560px">${curve(1000, 760, r.gorbe, r.heti_usd < 0 ? C.brick : C.green)}</div>
    <div style="position:absolute;left:0;right:0;top:1360px;text-align:center"><span class="big ${cls(r.heti_usd)}" style="font-size:90px">${usd(r.het_vegi)}</span><span class="sub" style="font-size:38px">${NB}a hét végén</span></div>`);
});

// ---- részvény képek ----
const R = D.reszveny;
if (R) {
port('RESZVENY_00_hook.png', hook('screener', 'Heti részvényszűrő', 'Csináltam egy<br>részvényelemző robotot.', 'Ezeket hozta<br>a héten:'));
port('RESZVENY_99_zaro.png', zaro('A részvények ára eshet is: a befektetett pénzed egy részét vagy akár az egészét elveszítheted.',
  'Ez nem befektetési tanács és nem vételi ajánlás. Tájékozódj, mielőtt bármit veszel!'));

  const sh = t => head('Pénzlab részvényszűrő', t);
  const badge = (t, c) => `<span style="border:2px solid ${c};color:${c};border-radius:999px;padding:4px 16px;font-size:24px;font-weight:700;letter-spacing:.06em;vertical-align:middle;box-shadow:0 0 14px ${c}55">${t}</span>`;
  const col = (title, c, items) => `<div class="card ${c === 'b' ? 'br' : ''}" style="flex:1;padding:44px 30px;text-align:center"><div class="big ${c}" style="font-size:44px">${title}</div><div style="margin-top:34px;display:flex;flex-direction:column;gap:22px">${(items.length ? items.slice(0, 6) : ['–']).map(i => `<div class="big c" style="font-size:52px">${esc(i)}</div>`).join('')}${items.length > 6 ? `<div class="sub">+${items.length - 6}</div>` : ''}</div></div>`;
  port('RESZVENY_01_mozgasok.png', sh('Mi változott a héten?') + `<div style="position:absolute;left:60px;right:60px;top:560px;display:flex;gap:36px">${col('Új a listán', 'g', R.uj)}${col('Kiesett', 'b', R.kiesett)}</div>
    ${R.visszatert.length ? `<div class="card sd" style="position:absolute;left:60px;right:60px;top:1330px;padding:36px;text-align:center"><div class="sub" style="font-size:34px">Visszatért</div><div class="big s" style="font-size:52px;margin-top:10px">${R.visszatert.slice(0, 4).map(esc).join(' · ')}</div></div>` : ''}`);
  port('RESZVENY_02_top5.png', sh('A heti top 5') + `<div class="card" style="position:absolute;left:60px;right:60px;top:560px;padding:16px 40px">
    ${R.top5.map((t, i) => { const s = (t.statusz || '').toLowerCase(); const b = s === 'új' ? badge('ÚJ', C.green) : s === 'visszatért' ? badge('VISSZATÉRT', C.sand) : '';
      return `<div style="display:grid;grid-template-columns:70px 1fr 170px;align-items:center;padding:30px 0;${i ? 'border-top:1px solid rgba(201,162,138,.18)' : ''}">
      <div class="big s" style="font-size:52px">${i + 1}.</div><div style="min-width:0"><div class="big c" style="font-size:48px">${esc(t.ticker)} ${b}</div><div class="sub" style="font-size:30px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.ceg)}</div></div>
      <div style="text-align:right"><div class="big g" style="font-size:58px">${esc(t.pont)}</div><div class="sub" style="font-size:22px">Pénzlab-pontszám</div></div></div>`; }).join('')}</div>`);
  const k = R.kiemeles;
  if (k) {
    let txt = String(k.szoveg).replace(/\s+/g, ' ').trim();
    if (txt.length > 330) { const cut = txt.slice(0, 330); const dot = cut.lastIndexOf('. '); txt = (dot > 150 ? cut.slice(0, dot + 1) : cut.replace(/\s\S*$/, '') + '…'); }
    port('RESZVENY_03_mi_elemzes.png', sh(esc(k.cimke || 'A hét kiemeltje')) + `<div class="card" style="position:absolute;left:60px;right:60px;top:560px;padding:56px 52px">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:20px"><div style="min-width:0"><div class="big c" style="font-size:80px">${esc(k.ticker)}</div><div class="sub">${esc(k.ceg)}</div></div>${k.pont ? `<div style="text-align:right"><div class="big g" style="font-size:90px">${esc(k.pont)}</div><div class="sub" style="font-size:24px">Pénzlab-pontszám</div></div>` : ''}</div>
      <div style="height:2px;background:rgba(159,196,138,.3);margin:40px 0"></div><div class="label" style="font-size:26px">MI-elemzés röviden</div>
      <div class="c" style="font-size:38px;line-height:1.45;margin-top:24px">${esc(txt)}</div></div>
      <div style="position:absolute;left:0;right:0;bottom:430px;text-align:center" class="b"><span style="font-size:34px;font-weight:600">Nem vételi ajánlás.</span></div>`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${j.html}</body></html>`, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(OUT, j.file) }); await page.close();
  }
  await browser.close();
  console.log(`${jobs.length} kép: ${OUT}`);
}
