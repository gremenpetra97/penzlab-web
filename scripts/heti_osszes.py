"""Visszamenőleges heti adatok: a robotok első élő kötésének hetétől az utolsó lezárt vasárnapig,
hetenként külön mappába (kimenet/<vasárnap>/adat.json). A részvényszűrőnek nincs heti előzménye
a táblázatban, ezért az csak a legutolsó hétbe kerül (a jelenlegi állapottal).
Használat: python scripts/heti_osszes.py [kimeneti_mappa]
"""
import json
import os
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_sheets as f  # noqa: E402
import heti_adatok as h  # noqa: E402


def weeks_between(first: date, last_sun: date):
    sun = first + timedelta(days=(6 - first.weekday()))
    out = []
    while sun <= last_sun:
        out.append(sun)
        sun += timedelta(days=7)
    return out


def first_day(recs):
    ds = [r.get("zaras_ido", "")[:10] for r in recs if r.get("zaras_ido")]
    return date.fromisoformat(min(ds)) if ds else None


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "heti_kepek_osszes")
    last_sun = h.last_sunday(datetime.now(ZoneInfo("Europe/Budapest")).date())
    sh = f.Sheets(json.loads(os.environ["GOOGLE_SA_JSON"]))
    bots = []
    for c in f.CFG["bots"]:
        sid = os.environ.get(c["secret"])
        if sid:
            recs = h.bot_records(sh, sid, c)
            bots.append((c, recs, first_day(recs)))
            print(f"{c['name']}: {len(recs)} élő kötés, első: {first_day(recs)}")
    starts = [d for _, _, d in bots if d]
    if not starts:
        sys.exit("Nincs élő kötés egyik robotnál sem.")
    stock = None
    if os.environ.get("STOCK_SHEET_ID"):
        sid = os.environ["STOCK_SHEET_ID"]
        try:
            meta = sh.api.get(spreadsheetId=sid, fields="sheets(properties(title))").execute()
            print("Részvény-táblázat fülei:", [s["properties"]["title"] for s in meta["sheets"]])
        except Exception as e:
            print("Fülek nem olvashatók:", e)
        stock = h.stock_week(sh, sid)
    weeks = weeks_between(min(starts), last_sun)
    for sun in weeks:
        mon, _ = h.week_of(sun)
        data = {"het_vasarnap": sun.isoformat(), "idoszak": h.period_label(mon, sun), "robotok": [],
                "reszveny": stock if sun == weeks[-1] else None}
        for c, recs, start in bots:
            if start and start <= sun:
                data["robotok"].append(h.bot_week(recs, c, mon, sun))
        d = out / sun.isoformat()
        d.mkdir(parents=True, exist_ok=True)
        (d / "adat.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(sun, [(b["nev"], len(b["kotesek"]), b["heti_pct"]) for b in data["robotok"]])


if __name__ == "__main__":
    main()
