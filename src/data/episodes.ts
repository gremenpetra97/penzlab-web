// Epizódok. Új rész = új elem a lista elején. youtubeId: a videó azonosítója (youtu.be/<ID>), amíg nincs kint, maradjon üres.
export type Episode = {
  slug: string;
  number: number;
  title: string;
  date: string; // YYYY-MM-DD
  youtubeId?: string;
  image: string;
  thumb?: string; // YouTube-bélyegkép (16:9)
  lead: string;
  keyNumbers?: { label: string; value: string; note?: string }[];
  takeaways: string[];
  table?: { caption: string; head: string[]; rows: string[][] };
  next?: string;
};

export const episodes: Episode[] = [
  {
    slug: '01-az-elso-fizetes',
    number: 1,
    title: 'Az első fizetés',
    date: '2026-11-30',
    youtubeId: 'qsCZTDgJsjw',
    image: '/img/feri30_fejet_fogja.webp',
    thumb: '/img/ep1_thumb.webp',
    lead:
      'Feri 22 éves, most kezdett junior minőségügyi mérnökként egy autóipari beszállítónál. Az interjún 700 000 forintról volt szó, a számláján mégis kevesebb jelent meg. Ráadásul most költözne el otthonról. Mi lesz most?',
    keyNumbers: [
      { label: 'Bruttó bér', value: '700 000 Ft' },
      { label: 'TB-járulék (18,5%)', value: '−129 500 Ft' },
      { label: 'SZJA 25 év alatt', value: '0 Ft', note: 'a 2026-os havi 715 765 Ft-os plafonig' },
      { label: 'Nettó bér', value: '570 500 Ft' },
    ],
    takeaways: [
      'A bruttó bér nem az, amivel gazdálkodsz: a nettóból kell kiindulni.',
      'A 18,5% TB-járulék a nyugdíjrendszerbe, az egészségbiztosításba és a munkaerőpiaci ellátásokba megy.',
      '25 éves korig a bér a plafonig SZJA-mentes. Ezért most a legkönnyebb félretenni.',
      'Egy jó kiinduló felosztás: 50% kötelező kiadás, 25% nem kötelező, 15% vésztartalék, 10% befektetés.',
      'Ha a terv nem jön ki, nem a felosztást dobjuk ki, hanem a kiadásokat tervezzük újra.',
    ],
    table: {
      caption: 'Feri 570 500 Ft-os nettójának felosztása',
      head: ['Kategória', 'Arány', 'Összeg / hó'],
      rows: [
        ['Kötelező kiadások', '50%', '285 250 Ft'],
        ['Nem kötelező kiadások', '25%', '142 625 Ft'],
        ['Vésztartalék', '15%', '85 575 Ft'],
        ['Befektetés', '10%', '57 050 Ft'],
      ],
    },
    next: 'A barátai mind mást mondanak: kripto, bankbetét, állampapír. A 2. részben szétszedjük az alapfogalmakat.',
  },
];
