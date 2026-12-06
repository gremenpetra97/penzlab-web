// Reels / Shorts. Új reel = új sor. A dátum a posztolás napja (YYYY-MM-DD):
// az oldal csak a már kiposztolt reeleket mutatja "kint van"-ként, a következő 2-t "hamarosan" címkével.
// A videó (rövid, néma hurok) és a borítókép a public/reels/ mappában van.
export type Reel = { id: string; date: string; title: string; tag: string; video?: string; poster: string };

export const reels: Reel[] = [
  { id: 'ROBOT-1', date: '2026-12-08', title: 'Csináltam egy kereskedő robotot: +2,7% az első héten', tag: 'Bot-labor', poster: '/reels/kereskedo_robot.jpg' },
  { id: 'R1', date: '2026-12-09', title: 'Egymillió a számládon? 5 év múlva csak 784 ezret ér', tag: 'Infláció', video: '/reels/R1.mp4', poster: '/reels/R1.jpg' },
  { id: 'R2', date: '2026-12-10', title: 'Miért drágább ugyanaz a bevásárlás? Egy szó a válasz', tag: 'Infláció', video: '/reels/R2.mp4', poster: '/reels/R2.jpg' },
  { id: 'RESZVENY-1', date: '2026-12-12', title: 'Csináltam egy részvényelemző robotot: ez a cég 5/7 pontot kapott', tag: 'Részvényszűrő', poster: '/reels/reszvenyelemzo_robot.jpg' },
  { id: 'R3', date: '2026-12-14', title: '5% fizetésemelés = 0 Ft? Így számold a reálbért', tag: 'Reálbér', video: '/reels/R3.mp4', poster: '/reels/R3.jpg' },
  { id: 'R4', date: '2026-12-16', title: 'Ez az egy szám drágítja meg a hiteled', tag: 'Alapkamat', video: '/reels/R4.mp4', poster: '/reels/R4.jpg' },
  { id: 'R5', date: '2026-12-17', title: 'Kamatozik a pénzed, mégis veszítesz? Ez a reálhozam', tag: 'Reálhozam', video: '/reels/R5.mp4', poster: '/reels/R5.jpg' },
  { id: 'R6', date: '2026-12-21', title: 'Vésztartalék: bank vagy kripto? Egyik sem úgy jó', tag: 'Vésztartalék', video: '/reels/R6.mp4', poster: '/reels/R6.jpg' },
];

// Build-idő szerinti szétválogatás (az oldal óránként újraépül, így magától frissül).
export function reelWall(today = new Date().toISOString().slice(0, 10), upcoming = 2) {
  const out = reels.filter((r) => r.date <= today).sort((a, b) => b.date.localeCompare(a.date)).map((r) => ({ ...r, soon: false }));
  const next = reels.filter((r) => r.date > today).sort((a, b) => a.date.localeCompare(b.date));
  // Ha még semmi nincs kint, a következő 4-et mutatjuk, hogy a fal ne legyen üres.
  return [...out, ...next.slice(0, out.length ? upcoming : 6).map((r) => ({ ...r, soon: true }))];
}
