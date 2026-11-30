# penzlab.hu

A Pénzlab weboldala (Astro, statikus, GitHub Pages).

## Mit hol írsz át
- `src/data/episodes.ts`: epizódok (új rész = új elem a lista elejére; `youtubeId` a videó azonosítója)
- `src/data/glossary.ts`: szójegyzék
- `src/data/site.ts`: közösségi linkek, menü
- `scripts/sheets_config.json`: a Google táblázatok fülei és oszlopai (robotok neve, induló tőke, szürke sorok kihagyása, MI-elemzés fül)

## Élő adatok
A `.github/workflows/deploy.yml` óránként lefut: a `scripts/fetch_sheets.py` beolvassa a táblázatokat,
`src/data/live/*.json`-t ír, majd újraépíti és közzéteszi az oldalt. A táblázatok adatai nem kerülnek a repóba.

GitHub Secrets (Settings → Secrets and variables → Actions):
- `GOOGLE_SA_JSON`: ugyanaz a szolgáltatásfiók-kulcs, mint a penzlab-bot repóban
- `BOT1_SHEET_ID`: Kereskedő robot 1 táblázata, `BOT2_SHEET_ID`: Kereskedő robot 2 táblázata (csak az „élő” sorok jelennek meg)
- `STOCK_SHEET_ID`: a részvényszűrő táblázata

A táblázatokat „Megtekintő” joggal meg kell osztani a szolgáltatásfiók e-mail-címével.
Ha egy secret hiányzik, az oldal a mintaadatot mutatja „Mintaadat” címkével.

## Helyi futtatás
```
npm install
npm run dev
```
