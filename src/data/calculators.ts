// Kalkulátor-oldalak: minden kalkulátor saját URL-t, címet, leírást és magyarázó szöveget kap (keresőoptimalizálás).
// calc = a src/components/calc/ alatti komponens neve; id = a data-calc azonosító.
export type Calc = {
  slug: string;
  id: string;
  calc: 'Netto' | 'Koltsegvetes' | 'Inflacio' | 'Realber' | 'Megtakaritas';
  name: string; // rövid név a kártyákon, menükben
  short: string; // egy sor a kártyákra
  h1: string;
  seoTitle: string;
  description: string;
  lead: string;
  icon: string;
  how: string[]; // "Hogyan számol?" bekezdések
  formula?: string;
  example?: string;
  faq: { q: string; a: string }[];
};

export const calculators: Calc[] = [
  {
    slug: 'netto-ber-kalkulator', short: 'Bruttóból nettó, 25 év alatti SZJA-mentességgel.', id: 'netto', calc: 'Netto', icon: 'Ft',
    name: 'Nettó bér kalkulátor',
    h1: 'Nettó bér kalkulátor 2026, 25 év alatti SZJA-mentességgel',
    seoTitle: 'Nettó bér kalkulátor 2026 – bruttóból nettó, 25 év alatti SZJA-mentességgel',
    description: 'Bérkalkulátor 2026: számold ki a bruttó bérből a nettót másodpercek alatt, 25 év alatti SZJA-mentességgel, és oszd is fel rögtön 50/25/15/10 arányban. Ingyenes, regisztráció nélkül.',
    lead: 'Írd be a bruttó béredet, és azonnal látod, mennyi érkezik a számládra. Ha még nem vagy 25 éves, a kalkulátor a SZJA-mentességet is beszámolja.',
    how: [
      'A bruttó bérből két levonás megy le: a 18,5%-os TB-járulék (10% nyugdíjjárulék, 7% egészségbiztosítási és 1,5% munkaerőpiaci járulék) és a 15%-os személyi jövedelemadó (SZJA).',
      '25 éves korig a bér havi 715 765 forintig (2026) SZJA-mentes. Ami e fölött van, arra már ilyenkor is 15% SZJA jár. A TB-járulékot a mentesség nem érinti.',
      'A kalkulátor egyszerűsített: nem számolja a családi adókedvezményt, a friss házasok és az anyák kedvezményeit. Ezekhez a NAV saját kalkulátorait érdemes használni.',
    ],
    formula: 'Nettó = Bruttó − 18,5% TB-járulék − 15% SZJA (25 év alatt csak a 715 765 Ft feletti részre)',
    example: '700 000 Ft bruttó 25 év alatt: 700 000 − 129 500 (TB) − 0 (SZJA) = 570 500 Ft nettó. Ugyanez 25 év felett: 465 500 Ft.',
    faq: [
      { q: 'Mennyi a nettó 700 000 Ft bruttóból 2026-ban?', a: '25 év alatt 570 500 Ft, mert a 18,5%-os TB-járulékot vonják le, SZJA-t nem. 25 év felett 465 500 Ft, mert a 15% SZJA (105 000 Ft) is levonódik.' },
      { q: 'Meddig jár a 25 év alatti SZJA-mentesség?', a: 'Egészen addig a hónapig, amelyben betöltöd a 25. életévedet. Havi 715 765 Ft-ig (2026) mentes a bér, a felette lévő részre 15% SZJA jár.' },
      { q: 'Miért kevesebb a nettó, mint amit a kalkulátor mutat?', a: 'Ha van például cafeteria, letiltás, önkéntes pénztári tagdíj vagy szakszervezeti tagdíj, azt a munkáltató szintén levonhatja. A bérpapírodon tételesen látod.' },
      { q: 'Mire használjam a nettó bért?', a: 'A havi tervet mindig a nettóból készítsd. A kalkulátor rögtön fel is osztja 50% kötelező kiadásra, 25% szabadon elkölthetőre, 15% vésztartalékra és 10% befektetésre.' },
    ],
  },
  {
    slug: 'koltsegvetes-kalkulator', short: 'Oszd fel a nettódat 50/25/15/10 vagy saját arányban.', id: 'koltsegvetes', calc: 'Koltsegvetes', icon: '%',
    name: 'Költségvetés kalkulátor',
    h1: 'Költségvetés kalkulátor: így oszd fel a havi fizetésed',
    seoTitle: 'Költségvetés kalkulátor – havi költségvetés tervező (50/25/15/10, 50/30/20)',
    description: 'Ingyenes havi költségvetés kalkulátor: oszd fel a nettó fizetésed kötelező kiadásra, szabad költésre, vésztartalékra és befektetésre. 50/25/15/10 vagy saját arányok.',
    lead: 'Add meg a havi nettódat, és a kalkulátor forintra pontosan megmutatja, mennyi mehet lakhatásra és számlákra, mennyit költhetsz szabadon, és mennyit tehetsz félre.',
    how: [
      'A Pénzlab ajánlott kiinduló felosztása 50/25/15/10: a nettó 50%-a kötelező kiadás (lakhatás, rezsi, élelmiszer, közlekedés), 25% nem kötelező kiadás, 15% vésztartalék, 10% befektetés.',
      'Ez az ismert 50/30/20-as szabály egy változata, amelyben a megtakarítás két részre válik: előbb a vésztartalékot töltöd fel, mellette pedig már kis összeggel elkezdesz befektetni.',
      'A százalékokat átírhatod a saját helyzetedre. Ha a kötelező kiadások többet visznek el 50%-nál, ne a felosztást dobd ki, hanem nézd meg, melyik kiadást lehet csökkenteni.',
    ],
    example: '570 500 Ft nettóból: 285 250 Ft kötelező kiadás, 142 625 Ft szabad költés, 85 575 Ft vésztartalék és 57 050 Ft befektetés havonta.',
    faq: [
      { q: 'Mi az az 50/30/20 szabály?', a: 'Egy egyszerű költségvetési ökölszabály: a nettó 50%-a szükséglet, 30%-a vágy, 20%-a megtakarítás. Az 50/25/15/10 ennek egy változata, külön vésztartalékkal és befektetéssel.' },
      { q: 'Mennyi vésztartalék kell?', a: 'Általában 3–6 havi kötelező kiadásnyi összeg, gyorsan elérhető helyen, például külön megtakarítási számlán vagy rövid lejáratú állampapírban.' },
      { q: 'Mit tegyek, ha nem jön ki a terv?', a: 'Írd össze egy hónap minden kiadását, és nézd meg, mi csökkenthető: előfizetések, ételrendelés, drága albérlet. Kezdetnek a kisebb félretett összeg is jobb a semminél.' },
      { q: 'A bruttóból vagy a nettóból számoljak?', a: 'Mindig a nettóból, mert az érkezik meg a számládra. Ha csak a bruttót tudod, előbb számold ki a nettót a nettó bér kalkulátorral.' },
    ],
  },
  {
    slug: 'inflacio-kalkulator', short: 'Mennyit ér a pénzed évek múlva az infláció után?', id: 'inflacio', calc: 'Inflacio', icon: '↓',
    name: 'Infláció kalkulátor',
    h1: 'Infláció kalkulátor: mennyit ér a pénzed évek múlva?',
    seoTitle: 'Infláció kalkulátor – mennyit ér a pénzem 5 vagy 10 év múlva?',
    description: 'Számold ki, mennyit veszít a pénzed az értékéből az infláció miatt. Add meg az összeget, a saját inflációs feltételezésedet és az éveket. Ingyenes infláció kalkulátor.',
    lead: 'Az infláció csendben dolgozik: a számládon ugyanannyi forint áll, de egyre kevesebbet tudsz venni belőle. A kalkulátor megmutatja, mennyit.',
    how: [
      'A kalkulátor azt számolja ki, mennyit érne a mai pénzben az összeged, ha a megadott évig kamat nélkül állna, miközben az árak minden évben a megadott inflációval nőnek.',
      'Az eredmény a vásárlóerő: mennyi mai forintnak megfelelő árut tudnál venni belőle. Mellette azt is látod, mennyibe kerülne majd ugyanaz a kosár, ami ma ennyibe kerül.',
      'Az inflációt te adod meg. Az aktuális adatot a KSH havonta közli; érdemes több értékkel is kipróbálni, például 3, 5 és 8 százalékkal.',
    ],
    formula: 'Mai pénzben = Összeg ÷ (1 + infláció)^évek',
    example: '1 000 000 Ft évi 5%-os infláció mellett 5 év alatt mai pénzben 783 526 Ft-ot ér, vagyis 216 474 Ft vásárlóerő olvad el.',
    faq: [
      { q: 'Mennyit ér 1 millió forint 5 év múlva?', a: 'Évi 5%-os infláció mellett mai pénzben kb. 783 500 Ft-ot, ha közben nem kamatozik. 3%-os inflációnál kb. 862 600 Ft-ot.' },
      { q: 'Honnan tudom az aktuális inflációt?', a: 'A KSH havonta közzéteszi a fogyasztói árindexet. Hosszabb távú tervezéshez érdemes a jegybank inflációs célja (3%) és a friss adat között több értékkel számolni.' },
      { q: 'Hogyan védhetem meg a pénzem az inflációtól?', a: 'Úgy, hogy olyan helyen tartod, ahol a hozam legalább az inflációt eléri. Ezt hívják pozitív reálhozamnak. A sima folyószámla erre általában nem alkalmas.' },
    ],
  },
  {
    slug: 'realber-kalkulator', short: 'Fizetésemelés kontra infláció: nőtt a reálbéred?', id: 'realber', calc: 'Realber', icon: '±',
    name: 'Reálbér kalkulátor',
    h1: 'Reálbér kalkulátor: tényleg emelés volt a béremelés?',
    seoTitle: 'Reálbér kalkulátor – fizetésemelés vs. infláció, mennyit ér a béremelés?',
    description: 'Fizetésemelés és infláció kalkulátor: számold ki, valójában nőtt vagy csökkent a reálbéred. Add meg a béredet, az emelés mértékét és az inflációt.',
    lead: 'Egy 5%-os béremelés jól hangzik. De ha közben az árak is 5%-kal nőttek, valójában semmivel sem tudsz többet venni a fizetésedből. Számold ki a sajátodat.',
    how: [
      'A reálbér a béred vásárlóereje: mennyi árut és szolgáltatást tudsz venni belőle. Akkor nő, ha a fizetésed gyorsabban emelkedik, mint az árak.',
      'A kalkulátor a pontos képlettel számol, nem egyszerű kivonással: 8% emelés és 6% infláció mellett a reálbér nem 2%-kal, hanem 1,9%-kal nő.',
    ],
    formula: 'Reálbér-változás = (1 + emelés) ÷ (1 + infláció) − 1',
    example: '570 500 Ft nettó, 5% emelés és 5% infláció: papíron 599 025 Ft, mai pénzben ugyanúgy 570 500 Ft, a reálbér változása 0%.',
    faq: [
      { q: 'Mi a különbség a nominális és a reálbér között?', a: 'A nominális bér a papíron lévő összeg. A reálbér azt mutatja, mennyit ér ez az árakhoz képest, vagyis mennyit tudsz venni belőle.' },
      { q: 'Mekkora béremelés kell, hogy ne veszítsek?', a: 'Legalább akkora, mint az infláció. Ha az árak 5%-kal nőttek, 5% emelés mellett a vásárlóerőd ugyanannyi marad, ennél kevesebbnél csökken.' },
      { q: 'Melyik inflációval számoljak?', a: 'Az elmúlt 12 hónap inflációjával, amit a KSH közöl. Ha a te kiadásaid (pl. albérlet) gyorsabban drágultak, számolj magasabbal is.' },
    ],
  },
  {
    slug: 'hozam-kalkulator', short: 'Havi megtakarítás kamatos kamattal, inflációval korrigálva.', id: 'megtakaritas', calc: 'Megtakaritas', icon: '↗',
    name: 'Hozam- és megtakarítás kalkulátor',
    h1: 'Hozam kalkulátor: mennyi lesz a havi megtakarításodból?',
    seoTitle: 'Hozam kalkulátor – kamatos kamat és havi megtakarítás kalkulátor inflációval',
    description: 'Kamatos kamat kalkulátor havi befizetéssel: számold ki, mennyi lehet a megtakarításodból X év alatt Y% hozammal, és mennyit érne ez inflációval korrigálva, mai pénzben.',
    lead: 'Havonta félreteszel egy összeget, és az évi valahány százalékos hozamot hoz. Mennyi lesz belőle 10 év múlva? És mennyi lenne, ha csak félretennéd, hozam nélkül?',
    how: [
      'A kalkulátor havi kamatos kamattal számol: minden hónap végén hozzáadja a befizetésedet, és az addig összegyűlt pénz után is jár a hozam. Ettől gyorsul fel hosszú távon a növekedés.',
      'Az eredményt két módon is látod: papíron (nominálisan), és inflációval korrigálva, vagyis mai pénzben. Az utóbbi mutatja meg, tényleg gyarapodott-e a pénzed.',
      'Összehasonlításként azt is kiírja, mennyi lenne, ha ugyanezt hozam nélkül tennéd félre. A különbség a hozam valódi haszna.',
      'Szemléltetés: a hozam nem garantált, és a kalkulátor nem számol adóval és költséggel. Óvatos becsléshez érdemes alacsonyabb hozammal is kipróbálni.',
    ],
    formula: 'Végösszeg = havi befizetés × ((1 + havi hozam)^hónapok − 1) ÷ havi hozam',
    example: 'Havi 30 000 Ft, évi 7,5% hozam, 10 év: a végösszeg kb. 5 265 700 Ft, ebből 3 600 000 Ft a befizetés. 5% inflációval korrigálva kb. 3 232 700 Ft, míg hozam nélkül csak kb. 2 210 100 Ft lenne mai pénzben.',
    faq: [
      { q: 'Mi az a kamatos kamat?', a: 'Amikor a kamat vagy hozam után is hozamot kapsz. Az első években alig látszik, de 10–20 év alatt a végösszeg nagy része már a hozamból jön.' },
      { q: 'Milyen hozammal számoljak?', a: 'Attól függ, hova teszed a pénzt. Az alacsony kockázatú formák (betét, állampapír) jellemzően kevesebbet hoznak, a részvények többet, de nagyobb kilengéssel. Érdemes több értékkel is kipróbálni.' },
      { q: 'Miért kell inflációval korrigálni?', a: 'Mert 10 év múlva ugyanannyi forint kevesebbet ér. Az inflációval korrigált összeg mutatja meg, mai áron mennyit tudnál venni belőle.' },
      { q: 'Számol a kalkulátor adóval?', a: 'Nem. Magyarországon a hozam után általában 15% SZJA és 13% szocho fizetendő, de például a TBSZ-számla vagy az állampapírok egy része kedvezményes lehet.' },
    ],
  },
];

export const calcBySlug = (s: string) => calculators.find((c) => c.slug === s);
export const calcById = (id: string) => calculators.find((c) => c.id === id);
