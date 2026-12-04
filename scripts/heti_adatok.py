"""Heti robot-reelsek adatai: az előző hét (hétfő–vasárnap) kötései és a részvénylista változásai.

Ugyanazokat a secreteket és beállításokat használja, mint a fetch_sheets.py.
Kimenet: heti_kepek/adat.json (ebből rajzol a heti_kepek.mjs).
Használat: python scripts/heti_adatok.py [kimeneti_mappa] [--datum YYYY-MM-DD]
A dátum a hét vasárnapja (alapértelmezés: a mai nap vagy az előző vasárnap, budapesti idő szerint).
"""
import json
import os
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_sheets as f  # noqa: E402

HONAP = ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."]


def week_of(sunday: date):
    """A vasárnapra végződő hét hétfője és vasárnapja."""
    return sunday - timedelta(days=6), sunday


def last_sunday(today: date):
    return today - timedelta(days=(today.weekday() + 1) % 7)


def period_label(mon: date, sun: date):
    return f"{HONAP[mon.month - 1]} {mon.day}. – {HONAP[sun.month - 1]} {sun.day}."


def bot_week(recs, c, mon: date, sun: date):
    """recs: a 'Lezart' fül élő sorai zárási idő szerint rendezve (instrumentummal kiegészítve)."""
    bal_col, pnl_col = c.get("balance_column"), c.get("pnl_column")
    start = float(c["start_balance"])
    lo, hi = mon.isoformat(), (sun + timedelta(days=1)).isoformat()
    bal = start
    before, trades, curve = start, [], []
    for r in recs:
        pnl = f.to_num(r.get(pnl_col)) or 0.0
        given = f.to_num(r.get(bal_col)) if bal_col else None
        bal = given if given is not None else bal + pnl
        z = r.get("zaras_ido", "")
        if z < lo:
            before = bal
        elif z < hi:
            irany = c.get("value_maps", {}).get("irany", {}).get(r.get("irany", ""), r.get("irany", ""))
            trades.append({"zaras": z, "nyitas": r.get("nyitas_ido", ""), "instrumentum": r.get("piac", ""),
                           "irany": irany, "belepo": f.to_num(r.get("belepo")), "kilepo": f.to_num(r.get("kilepo")),
                           "eredmeny": round(pnl, 2), "egyenleg": round(bal, 2)})
            curve.append(round(bal, 2))
    end = curve[-1] if curve else before
    return {
        "nev": c["name"], "indulo": start, "het_eleji": round(before, 2), "het_vegi": round(end, 2),
        "heti_usd": round(end - before, 2), "heti_pct": round((end - before) / before * 100, 2) if before else 0.0,
        "indulas_ota_pct": round((end - start) / start * 100, 2),
        "kotesek": trades, "nyero": sum(1 for t in trades if t["eredmeny"] > 0),
        "gorbe": [round(before, 2)] + curve,
    }


def bot_records(sh, sid, c):
    header, rows = f.table(sh.grid(sid, c["tab"]))
    recs = [r for r, _ in rows if f.matches(r, c.get("only_rows"))]
    spec = c.get("instrument_from")
    for r in recs:
        if spec and not r.get(spec["column"]):
            r[spec["column"]] = f.guess_instrument(r, spec)
    recs.sort(key=lambda r: r.get("zaras_ido", ""))
    return recs


def stock_week(sh, sid, c=None):
    """Top 5, új belépők, visszatértek, kiesettek és egy MI-kiemelés. Kritériumoszlop soha nem kerül bele."""
    c = c or f.CFG["stock"]
    data = f.build_stock(sh, sid, c)
    rows = data["rows"]
    pont = lambda r: f.to_num(str(r.get("Pénzlab-pontszám", "")).split("/")[0]) or 0
    top5 = sorted(rows, key=pont, reverse=True)[:5]
    status = lambda s: [r["Ticker"] for r in rows if r.get("Státusz", "").strip().lower() == s]
    # kiesettek: a listában "Kiesett" státuszú sorok (a weboldal ezeket kihagyja)
    tab = c["tab"] or sh.first_tab(sid)
    header, all_rows = f.table(sh.grid(sid, tab))
    kiesett = []
    for rec, cells in all_rows:
        if str(cells[0][0]).strip().lower().startswith((c.get("stop_at_row_starting") or "\0").lower()):
            break
        if rec.get("Státusz", "").strip().lower() == "kiesett":
            kiesett.append(rec.get("Ticker", ""))
    kiemeles = None
    for t in data["top"]:
        if t.get("analysis"):
            kiemeles = {"ticker": t.get("Ticker", ""), "ceg": t.get("Cég", t.get("Név", "")),
                        "cimke": t.get("label", ""), "szoveg": t["analysis"],
                        "pont": next((r["Pénzlab-pontszám"] for r in rows if r.get("Ticker") == t.get("Ticker")), "")}
            break
    short = lambda r: {"ticker": r.get("Ticker", ""), "ceg": r.get("Cég", ""), "pont": r.get("Pénzlab-pontszám", ""),
                       "statusz": r.get("Státusz", ""), "hetek": r.get("Hetek a listán", ""), "szektor": r.get("Szektor", "")}
    # a hét főszereplője: az MI-kiemelés cége, különben a legjobb pontszámú új belépő, különben a lista első helyezettje
    fo_row = None
    if kiemeles:
        fo_row = next((r for r in rows if r.get("Ticker") == kiemeles["ticker"]), None)
    if fo_row is None:
        ujak = [r for r in rows if r.get("Státusz", "").strip().lower() == "új"]
        fo_row = max(ujak, key=pont) if ujak else (top5[0] if top5 else None)
    fo = dict(short(fo_row), mi=(kiemeles or {}).get("szoveg", "") if kiemeles and fo_row and kiemeles["ticker"] == fo_row.get("Ticker") else "") if fo_row else None
    return {
        "top5": [short(r) for r in top5], "fo": fo,
        "uj": status("új"), "visszatert": status("visszatért"), "kiesett": [k for k in kiesett if k],
        "kiemeles": kiemeles,
    }


def main():
    args = sys.argv[1:]
    out = Path(args[0]) if args and not args[0].startswith("--") else Path("heti_kepek")
    today = datetime.now(ZoneInfo("Europe/Budapest")).date()
    if "--datum" in args:
        today = date.fromisoformat(args[args.index("--datum") + 1])
    mon, sun = week_of(last_sunday(today))
    data = {"het_vasarnap": sun.isoformat(), "idoszak": period_label(mon, sun), "robotok": [], "reszveny": None}
    sa = os.environ.get("GOOGLE_SA_JSON")
    if sa:
        sh = f.Sheets(json.loads(sa))
        for c in f.CFG["bots"]:
            sid = os.environ.get(c["secret"])
            if sid:
                b = bot_week(bot_records(sh, sid, c), c, mon, sun)
                data["robotok"].append(b)
                print(f"{c['name']}: {len(b['kotesek'])} kötés, heti {b['heti_pct']}%")
        if os.environ.get("STOCK_SHEET_ID"):
            data["reszveny"] = stock_week(sh, os.environ["STOCK_SHEET_ID"])
            print(f"Részvény: top5 {len(data['reszveny']['top5'])}, új {len(data['reszveny']['uj'])}")
    else:
        print("Nincs GOOGLE_SA_JSON: üres adat.")
    out.mkdir(parents=True, exist_ok=True)
    (out / "adat.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
