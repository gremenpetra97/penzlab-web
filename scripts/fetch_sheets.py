"""A kereskedő robot és a részvényelemző Google táblázatából JSON-t készít az oldalnak.

Környezeti változók (GitHub Secrets): GOOGLE_SA_JSON, BOT1_SHEET_ID, BOT2_SHEET_ID, STOCK_SHEET_ID
(a robotok secret-neve a sheets_config.json "bots" listájában áll).
Ha egy táblázat azonosítója hiányzik, az ahhoz tartozó mintaadat marad.
Beállítások: scripts/sheets_config.json (fülnevek, oszlopok).
"""
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "live"
CFG = json.loads((ROOT / "scripts" / "sheets_config.json").read_text(encoding="utf-8"))
NOW = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_num(v):
    """Szám a cella elejéről, pl. '-178.5 (kistoppolt)' -> -178.5; '1.234,5' -> 1234.5."""
    if v is None:
        return None
    s = str(v).replace("\u00a0", "").replace(" ", "")
    m = re.match(r"[$€]?(-?[\d.,]+)", s)
    if not m:
        return None
    n = m.group(1)
    if re.fullmatch(r"-?[\d.]+,\d+", n):
        n = n.replace(".", "").replace(",", ".")
    else:
        n = n.replace(",", "")
    try:
        return float(n)
    except ValueError:
        return None


def pick(rec, columns, value_maps=None, value_formats=None):
    """A config 'columns' listája: [forrás oszlop, megjelenített név].
    value_formats: pl. {"Pont (max 7)": "{}/7"} -> "6" helyett "6/7"."""
    out = {}
    for src, label in columns:
        v = rec.get(src, "")
        v = (value_maps or {}).get(src, {}).get(v, v)
        fmt = (value_formats or {}).get(src)
        if fmt and v != "":
            v = fmt.format(v)
        out[label] = v
    return out


def matches(rec, cond):
    return all(rec.get(k, "").strip().lower() == str(v).lower() for k, v in (cond or {}).items())


def find_col(header, wanted, patterns):
    if wanted:
        if wanted not in header:
            sys.exit(f"Nincs ilyen oszlop: {wanted!r}. Fejléc: {header}")
        return wanted
    for p in patterns:
        for h in header:
            if re.search(p, h, re.I):
                return h
    return None


def is_grey(color):
    """Szürke háttér: r≈g≈b, és nem fehér/fekete."""
    if not color:
        return False
    r, g, b = (color.get(k, 0.0) for k in ("red", "green", "blue"))
    return max(r, g, b) - min(r, g, b) < 0.06 and 0.35 < (r + g + b) / 3 < 0.97


class Sheets:
    def __init__(self, info):
        from google.oauth2 import service_account
        from googleapiclient.discovery import build
        creds = service_account.Credentials.from_service_account_info(
            info, scopes=["https://www.googleapis.com/auth/spreadsheets.readonly"])
        self.api = build("sheets", "v4", credentials=creds, cache_discovery=False).spreadsheets()

    def first_tab(self, sid):
        meta = self.api.get(spreadsheetId=sid, fields="sheets(properties(title))").execute()
        return meta["sheets"][0]["properties"]["title"]

    def grid(self, sid, tab, with_format=False):
        """Sorok listája: minden cella (szöveg, háttérszín)."""
        rng = f"'{tab}'!A1:AZ5000"
        if not with_format:
            vals = self.api.values().get(spreadsheetId=sid, range=rng).execute().get("values", [])
            return [[(c, None) for c in row] for row in vals]
        res = self.api.get(
            spreadsheetId=sid, ranges=[rng], includeGridData=True,
            fields="sheets(data(rowData(values(formattedValue,effectiveFormat(backgroundColor)))))",
        ).execute()
        rows = res["sheets"][0]["data"][0].get("rowData", [])
        return [[(v.get("formattedValue", ""), v.get("effectiveFormat", {}).get("backgroundColor"))
                 for v in r.get("values", [])] for r in rows]


def table(grid):
    header = [str(c[0]).strip() for c in grid[0]]
    out = []
    for raw in grid[1:]:
        cells = raw + [("", None)] * (len(header) - len(raw))
        rec = {h: str(cells[i][0]).strip() for i, h in enumerate(header) if h}
        if any(rec.values()):
            out.append((rec, cells[: len(header)]))
    return [h for h in header if h], out


def guess_instrument(rec, spec):
    """Instrumentum a 'jel' szövegéből, ha a táblázatban nincs külön oszlop."""
    for col, pattern, out in spec["rules"]:
        if pattern.startswith("<"):  # számfeltétel, pl. belépő ár < 10
            n = to_num(rec.get(col))
            if n is not None and n < float(pattern[1:]):
                return out
            continue
        m = re.search(pattern, rec.get(col, ""), re.I)
        if m:
            return out.replace("{1}", m.group(1).strip() if m.groups() else "")
    return spec.get("default", "")


def build_bot(sh, sid, c):
    header, rows = table(sh.grid(sid, c["tab"]))
    recs = [r for r, _ in rows if matches(r, c.get("only_rows"))]
    spec = c.get("instrument_from")
    if spec:
        col = spec["column"]
        for r in recs:
            if not r.get(col):
                r[col] = guess_instrument(r, spec)
        if col not in header:
            header = header + [col]
    if c.get("sort_by"):
        recs.sort(key=lambda r: r.get(c["sort_by"], ""))  # ISO dátum: szövegként is jól rendez
    bal_col, pnl_col = c.get("balance_column"), c.get("pnl_column")
    current = None
    if bal_col:
        for r in reversed(recs):
            current = to_num(r.get(bal_col))
            if current is not None:
                break
    if current is None:  # még nincs vezetett egyenleg: induló tőke + lezárt eredmények
        current = c["start_balance"] + sum(to_num(r.get(pnl_col)) or 0 for r in recs) if pnl_col else c["start_balance"]
    # ha egy oszlop nincs a táblázatban (pl. még nincs 'piac'), ne jelenjen meg üresen
    cols = [(src, label) for src, label in c["columns"] if src in header]
    labels = [label for _, label in cols]
    pnl_label = next((label for src, label in cols if src == pnl_col), None)
    last = [pick(r, cols, c.get("value_maps")) for r in recs[-c["last_n"]:]][::-1]
    # egyenleggörbe a weboldalnak: induló tőke, majd minden élő zárás utáni egyenleg
    bal = float(c["start_balance"])
    history = [{"t": "", "b": round(bal, 2)}]
    for r in recs:
        given = to_num(r.get(bal_col)) if bal_col else None
        bal = given if given is not None else bal + (to_num(r.get(pnl_col)) or 0.0)
        history.append({"t": str(r.get(c.get("sort_by") or "", ""))[:16], "b": round(bal, 2)})
    wins = sum(1 for r in recs if (to_num(r.get(pnl_col)) or 0) > 0)
    return {
        "trades": len(recs), "wins": wins, "history": history,
        "name": c["name"], "description": c.get("description", ""), "currency": c["currency"],
        "startBalance": c["start_balance"], "currentBalance": round(current, 2),
        "columns": labels, "pnlColumn": pnl_label, "positions": last,
    }


def strip_advice(text):
    """A weboldalon nincs vételi ajánlás: a 'Javaslat: ...' mondatokat a bekezdés végéig kiveszi."""
    return re.sub(r"\s*(?:Javaslat|Ajánlás|Összegzés: (?:vételre|vegyél))\s*:[^\n]*", "", text).strip()


def split_warning(text):
    """Az MI-szöveg elején álló '⚠ ...' bekezdést külön veszi; a '⚠ nincs' figyelmeztetést elhagyja."""
    text = strip_advice(str(text).strip())
    if not text.startswith("⚠"):
        return text, ""
    head, _, body = text.partition("\n\n")
    note = head.lstrip("⚠ ").strip()
    m = re.match(r"(?i)nincs\s*(?:figyelmeztetés)?\s*\(?(.*?)\)?$", note)
    if m:
        note = m.group(1).strip()
    return body.strip() or text, note


def build_stock(sh, sid, c=None):
    c = c or CFG["stock"]
    tab = c["tab"] or sh.first_tab(sid)
    header, rows = table(sh.grid(sid, tab, with_format=c["skip_grey_rows"]))
    stop = (c.get("stop_at_row_starting") or "").lower()
    kept = []
    for rec, cells in rows:
        first = str(cells[0][0]).strip().lower() if cells else ""
        if stop and first.startswith(stop):
            break
        if c.get("skip_rows") and matches(rec, c["skip_rows"]):
            continue
        if c["skip_grey_rows"]:
            filled = [col for txt, col in cells if str(txt).strip()]
            if filled and sum(is_grey(col) for col in filled) * 2 >= len(filled):
                continue
        kept.append(rec)
    top = []
    if c.get("ai_tab"):
        try:
            ah, arows = table(sh.grid(sid, c["ai_tab"]))
        except Exception as e:  # a fül még nem létezik
            print(f"MI-elemzés fül nem olvasható ({c['ai_tab']}): {e}")
            ah, arows = [], []
        if ah:
            text_col = find_col(ah, None, [r"elemz", r"analys"])
            label_col = find_col(ah, None, [r"típus", r"tipus", r"címke", r"label"])
            date_col = find_col(ah, None, [r"dátum", r"datum", r"date"])
            if date_col and arows:
                latest = max(r[0].get(date_col, "") for r in arows)
                arows = [r for r in arows if r[0].get(date_col) == latest]
            for rec, _ in arows[: c["top_n"]]:
                if not rec.get(text_col):
                    continue
                item = {k: rec.get(k, "") for k in ah if k not in (text_col, label_col, date_col)}
                item["analysis"], item["note"] = split_warning(rec[text_col])
                if label_col:
                    item["label"] = rec.get(label_col, "")
                top.append(item)
    rows_out = [pick(r, c["columns"], None, c.get("value_formats")) for r in kept]
    # a hét cége: az MI által elemzett új belépő (ha nincs, az első elemzett cég), a pontszámával
    pick_top = next((t for t in top if "új" in t.get("label", "").lower()), top[0] if top else None)
    week = None
    if pick_top:
        tick = pick_top.get("Ticker", "")
        row = next((r for r in rows_out if r.get("Ticker") == tick), {})
        week = {**row, **pick_top}
    return {"sample": False, "updated": NOW, "columns": [label for _, label in c["columns"]],
            "rows": rows_out, "top": top, "week": week}


def main():
    sa = os.environ.get("GOOGLE_SA_JSON")
    bot_ids = [(c, os.environ.get(c["secret"])) for c in CFG["bots"]]
    stock_id = os.environ.get("STOCK_SHEET_ID")
    if not sa or not (any(i for _, i in bot_ids) or stock_id):
        print("Nincs beállítva GOOGLE_SA_JSON / *_SHEET_ID: mintaadat marad.")
        return
    sh = Sheets(json.loads(sa))
    bots = []
    for c, sid in bot_ids:
        if sid:
            b = build_bot(sh, sid, c)
            bots.append(b)
            print(f"{c['name']}: egyenleg {b['currentBalance']}, {len(b['positions'])} pozíció")
    if bots:
        data = {"sample": False, "updated": NOW, "bots": bots}
        (OUT / "bot.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    if stock_id:
        data = build_stock(sh, stock_id)
        (OUT / "reszveny.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"reszveny.json: {len(data['rows'])} részvény, {len(data['top'])} elemzés")


if __name__ == "__main__":
    main()
