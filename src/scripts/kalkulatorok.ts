// A Kalkulátorok oldal logikája: számolás, kijelzés és story-kép (1080x1920) mentése.
const ft = (n: number) => Math.round(n).toLocaleString('hu-HU') + ' Ft';
const pc = (n: number, d = 1) => (n > 0 ? '+' : '') + n.toLocaleString('hu-HU', { maximumFractionDigits: d }) + '%';
const num = (v: string) => { const n = Number(String(v).replace(',', '.').replace(/\s/g, '')); return Number.isFinite(n) ? n : 0; };

type Story = { title: string; label: string; value: string; color: string; rows: [string, string][]; foot: string };
const stories: Record<string, Story> = {};

function wire(id: string, compute: (v: Record<string, number>, el: (k: string) => HTMLElement | null, flags: Record<string, boolean>) => void) {
  const root = document.querySelector<HTMLElement>(`[data-calc="${id}"]`);
  if (!root) return;
  const el = (k: string) => root.querySelector<HTMLElement>(`[data-o="${k}"]`);
  const inputs = [...root.querySelectorAll<HTMLInputElement>('input')];
  const update = () => {
    const v: Record<string, number> = {}, f: Record<string, boolean> = {};
    inputs.forEach((i) => { if (i.type === 'checkbox') f[i.name] = i.checked; else if (!i.name.endsWith('_r')) v[i.name] = num(i.value); });
    compute(v, el, f);
  };
  inputs.forEach((i) => {
    i.addEventListener('input', () => {
      // a csúszka és a számmező együtt mozog
      const pair = i.name.endsWith('_r') ? root.querySelector<HTMLInputElement>(`input[name="${i.name.slice(0, -2)}"]`) : root.querySelector<HTMLInputElement>(`input[name="${i.name}_r"]`);
      if (pair) pair.value = i.value;
      update();
    });
  });
  update();
}

// 1. Nettó bér + felosztás
const CAP = 715765;
const PARTS = [
  { l: 'Kötelező kiadások', p: 0.5, c: '#c9a28a' },
  { l: 'Nem kötelező', p: 0.25, c: '#e07a5f' },
  { l: 'Vésztartalék', p: 0.15, c: '#9fc48a' },
  { l: 'Befektetés', p: 0.1, c: '#5f8f4e' },
];
wire('netto', (v, el, f) => {
  const g = Math.max(0, v.g || 0);
  const tb = g * 0.185;
  const szja = f.u25 ? Math.max(0, g - CAP) * 0.15 : g * 0.15;
  const net = g - tb - szja;
  el('net')!.textContent = ft(net);
  el('tb')!.textContent = '−' + ft(tb);
  el('szja')!.textContent = szja ? '−' + ft(szja) : '0 Ft';
  const r = 15.9155, C = 100; let off = 0;
  el('donut')!.innerHTML = PARTS.map((p) => {
    const s = `<circle cx="21" cy="21" r="${r}" fill="none" stroke="${p.c}" stroke-width="6" stroke-dasharray="${p.p * C - 0.8} ${C}" stroke-dashoffset="${-off}" />`;
    off += p.p * C; return s;
  }).join('');
  el('legend')!.innerHTML = PARTS.map((p) => `<li><span><i style="background:${p.c}"></i>${p.l} ${p.p * 100}%</span><b>${ft(net * p.p)}</b></li>`).join('');
  stories.netto = {
    title: 'Mennyi lesz a nettóm?', label: `Bruttó ${ft(g)} → nettó`, value: ft(net), color: '#9fc48a',
    rows: PARTS.map((p) => [`${p.l} (${p.p * 100}%)`, ft(net * p.p)] as [string, string]),
    foot: f.u25 ? '25 év alatti SZJA-mentességgel' : 'SZJA-mentesség nélkül',
  };
});

// 1/b. Költségvetés: saját százalékokkal
wire('koltsegvetes', (v, el) => {
  const net = Math.max(0, v.net || 0);
  const pc4 = [v.k || 0, v.n || 0, v.v || 0, v.b || 0];
  const total = pc4.reduce((a, b) => a + b, 0);
  const parts = PARTS.map((p, i) => ({ ...p, p: pc4[i] / 100 }));
  const sum = el('sum')!;
  sum.textContent = total === 100 ? 'Összesen: 100%' : `Összesen: ${total}% – a négy szám összege 100% legyen`;
  sum.className = total === 100 ? 'sum' : 'sum bad';
  const r = 15.9155, C = 100, scale = total > 0 ? 100 / total : 0; let off = 0;
  el('donut')!.innerHTML = parts.map((p) => {
    const len = p.p * 100 * scale;
    const s = `<circle cx="21" cy="21" r="${r}" fill="none" stroke="${p.c}" stroke-width="6" stroke-dasharray="${Math.max(0, len - 0.8)} ${C}" stroke-dashoffset="${-off}" />`;
    off += len; return s;
  }).join('');
  el('legend')!.innerHTML = parts.map((p) => `<li><span><i style="background:${p.c}"></i>${p.l} ${Math.round(p.p * 100)}%</span><b>${ft(net * p.p)}</b></li>`).join('');
  const save = net * (parts[2].p + parts[3].p);
  el('save')!.textContent = ft(save);
  el('year')!.textContent = ft(net * parts[2].p * 12);
  stories.koltsegvetes = {
    title: 'Így osztom fel a fizetésem', label: `Havi nettó: ${ft(net)}`, value: ft(save) + ' / hó', color: '#9fc48a',
    rows: parts.map((p) => [`${p.l} (${Math.round(p.p * 100)}%)`, ft(net * p.p)] as [string, string]),
    foot: 'Félretéve: vésztartalék + befektetés',
  };
});

// 2. Infláció
wire('inflacio', (v, el) => {
  const a = Math.max(0, v.a || 0), i = (v.i || 0) / 100, n = Math.max(0, v.n || 0);
  const real = a / Math.pow(1 + i, n);
  el('real')!.textContent = ft(real);
  el('bar')!.style.width = (a ? (real / a) * 100 : 0) + '%';
  el('loss')!.textContent = '−' + ft(a - real);
  el('basket')!.textContent = ft(a * Math.pow(1 + i, n));
  stories.inflacio = {
    title: 'Mennyit olvad a pénzem?', label: `${ft(a)} ennyit ér ${n} év múlva`, value: ft(real), color: '#e07a5f',
    rows: [['Éves infláció', pc(v.i || 0).replace('+', '')], ['Elolvadt vásárlóerő', '−' + ft(a - real)], ['Ugyanaz a kosár ennyi lesz', ft(a * Math.pow(1 + i, n))]],
    foot: 'Ha csak a számládon ül, kamat nélkül',
  };
});

// 3. Reálbér
wire('realber', (v, el) => {
  const w = Math.max(0, v.w || 0), r = (v.r || 0) / 100, i = (v.i || 0) / 100;
  const realChange = (1 + r) / (1 + i) - 1;
  const nom = w * (1 + r), realW = nom / (1 + i);
  const pEl = el('pct')!;
  pEl.textContent = pc(realChange * 100);
  pEl.className = realChange >= 0 ? 'neon-g' : 'neon-b';
  el('nom')!.textContent = ft(nom);
  el('realw')!.textContent = ft(realW);
  const d = el('diff')!; d.textContent = (realW - w >= 0 ? '+' : '−') + ft(Math.abs(realW - w)); d.className = realW >= w ? 'pos' : 'neg';
  const verdict = Math.abs(realChange) < 0.0005 ? 'Nulla: az emelést pont megette az infláció.' : realChange > 0 ? 'Valódi emelés: többet tudsz venni a béredből, mint eddig.' : 'Papíron emelés, valójában kevesebbet tudsz venni a béredből.';
  el('verdict')!.textContent = verdict;
  stories.realber = {
    title: 'Tényleg emelés volt?', label: `${pc(v.r || 0)} emelés, ${String(v.i || 0).replace('.', ',')}% infláció`, value: pc(realChange * 100), color: realChange >= 0 ? '#9fc48a' : '#e07a5f',
    rows: [['Új nettó a papíron', ft(nom)], ['Mai pénzben', ft(realW)], ['Valódi különbség / hó', (realW - w >= 0 ? '+' : '−') + ft(Math.abs(realW - w))]],
    foot: verdict,
  };
});

// 4. Megtakarítás: havi befizetés, havi kamatos kamat
wire('megtakaritas', (v, el) => {
  const m = Math.max(0, v.m || 0), y = (v.y || 0) / 100, n = Math.max(1, Math.round(v.n || 1)), inf = (v.i || 0) / 100;
  const mr = Math.pow(1 + y, 1 / 12) - 1;
  const series: { fv: number; paid: number }[] = [{ fv: 0, paid: 0 }];
  let fv = 0;
  for (let k = 1; k <= n * 12; k++) { fv = fv * (1 + mr) + m; if (k % 12 === 0) series.push({ fv, paid: m * k }); }
  const paid = m * n * 12, defl = Math.pow(1 + inf, n);
  el('fv')!.textContent = ft(fv);
  el('paid')!.textContent = ft(paid);
  el('gain')!.textContent = '+' + ft(fv - paid);
  el('fvReal')!.textContent = ft(fv / defl);
  el('paidReal')!.textContent = ft(paid / defl);
  const W = 300, H = 140, max = Math.max(fv, 1);
  const pts = (key: 'fv' | 'paid') => series.map((s, i) => `${((i / n) * W).toFixed(1)},${(H - (s[key] / max) * H).toFixed(1)}`).join(' ');
  el('chart')!.innerHTML =
    `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc48a" stop-opacity=".3"/><stop offset="1" stop-color="#9fc48a" stop-opacity="0"/></linearGradient></defs>` +
    `<polygon points="0,${H} ${pts('fv')} ${W},${H}" fill="url(#sg)"/>` +
    `<polyline points="${pts('paid')}" fill="none" stroke="#c9a28a" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>` +
    `<polyline points="${pts('fv')}" fill="none" stroke="#9fc48a" stroke-width="3" vector-effect="non-scaling-stroke" style="filter:drop-shadow(0 0 5px #9fc48a)"/>`;
  stories.megtakaritas = {
    title: 'Mi lesz a havi félretételből?', label: `Havi ${ft(m)}, ${n} év, évi ${String(v.y || 0).replace('.', ',')}%`, value: ft(fv), color: '#9fc48a',
    rows: [['Ha csak félreteszed', ft(paid)], ['Hozammal, infl. korrigálva', ft(fv / defl)], ['Hozam nélkül, infl. korr.', ft(paid / defl)]],
    foot: 'Szemléltetés, a hozam nem garantált',
  };
});

// Story-kép
const logo = new Image(); logo.src = document.querySelector<HTMLImageElement>('.brand img')?.src ?? '/img/logo-dark.png';
function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(' '); let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t;
  }
  ctx.fillText(line, x, y); return y + lh;
}
async function makeStory(s: Story): Promise<Blob | null> {
  await document.fonts.ready;
  const c = document.getElementById('storyCanvas') as HTMLCanvasElement;
  const ctx = c.getContext('2d')!;
  const W = 1080, H = 1920, D = 'Space Grotesk Variable, sans-serif';
  ctx.fillStyle = '#1e1a14'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(900, 200, 50, 900, 200, 1100); g.addColorStop(0, 'rgba(159,196,138,.18)'); g.addColorStop(1, 'rgba(159,196,138,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(159,196,138,.06)'; ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 72) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 72) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, 90, 130, 150, 152);
  ctx.fillStyle = '#ece3d8'; ctx.font = `700 54px ${D}`; ctx.fillText('Pénzlab', 270, 225);
  ctx.fillStyle = '#c9a28a'; ctx.font = `600 34px ${D}`; ctx.fillText('KALKULÁTOR', 90, 430);
  ctx.fillStyle = '#ece3d8'; ctx.font = `700 84px ${D}`;
  let y = wrapText(ctx, s.title, 90, 530, 900, 96);
  ctx.fillStyle = '#b6a593'; ctx.font = `500 40px ${D}`;
  y = wrapText(ctx, s.label, 90, y + 50, 900, 52);
  ctx.save(); ctx.shadowColor = s.color; ctx.shadowBlur = 40; ctx.fillStyle = s.color;
  let size = 150; ctx.font = `700 ${size}px ${D}`;
  while (ctx.measureText(s.value).width > 900 && size > 60) { size -= 6; ctx.font = `700 ${size}px ${D}`; }
  ctx.fillText(s.value, 90, y + size + 20); ctx.restore();
  y += size + 130;
  ctx.font = `500 40px ${D}`;
  for (const [k, v] of s.rows) {
    ctx.strokeStyle = '#3d3428'; ctx.beginPath(); ctx.moveTo(90, y - 52); ctx.lineTo(990, y - 52); ctx.stroke();
    ctx.fillStyle = '#b6a593'; ctx.textAlign = 'left'; ctx.fillText(k, 90, y);
    ctx.fillStyle = '#ece3d8'; ctx.textAlign = 'right'; ctx.fillText(v, 990, y);
    y += 100;
  }
  ctx.textAlign = 'left'; ctx.fillStyle = '#c9a28a'; ctx.font = `500 34px ${D}`;
  wrapText(ctx, s.foot, 90, y + 10, 900, 46);
  ctx.fillStyle = '#9fc48a'; ctx.font = `700 52px ${D}`; ctx.fillText('Számold ki te is: penzlab.hu', 90, 1740);
  ctx.fillStyle = '#b6a593'; ctx.font = `400 28px ${D}`; ctx.fillText('Oktatási célú szemléltetés, nem pénzügyi tanácsadás.', 90, 1810);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
document.querySelectorAll<HTMLButtonElement>('[data-story]').forEach((b) => b.addEventListener('click', async () => {
  const s = stories[b.dataset.story!]; if (!s) return;
  const blob = await makeStory(s); if (!blob) return;
  const file = new File([blob], `penzlab-${b.dataset.story}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) { try { await nav.share({ files: [file], title: 'Pénzlab kalkulátor' }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}));
