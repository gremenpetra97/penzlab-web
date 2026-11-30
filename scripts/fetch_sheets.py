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
    if v is None:
        return None
    s = re.sub(r"[\s$€%]|Ft|USD", "", str(v)).replace(" ", "")
    if re.fullmatch(r"-?[\d.]+,\d+", s):
        s = s.replace(".", "").replace(",", ".")
    else:
        s = s.replace(",", "")
    try:
        return float(s)
    except ValueError:
        return None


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


def build_bot(sh, sid, c):
    header, rows = table(sh.grid(sid, c["tab"]))
    if not rows:
        sys.exit(f"A(z) {c['tab']!r} fül üres.")
    bal_col = find_col(header, c["balance_column"], [r"egyenleg", r"balance", r"számla"])
    pnl_col = find_col(header, c["pnl_column"], [r"eredm", r"profit", r"p&?l", r"nyeres"])
    cols = c["columns"] or [h for h in header if h != bal_col]
    current = None
    if bal_col:
        for rec, _ in reversed(rows):
            current = to_num(rec.get(bal_col))
            if current is not None:
                break
    if current is None:
        sys.exit(f"Nem találom az aktuális egyenleget. Fejléc: {header} – állítsd be a balance_column-t.")
    last = [rec for rec, _ in rows[-c["last_n"]:]][::-1]
    return {
        "name": c["name"], "description": c.get("description", ""), "currency": c["currency"],
        "startBalance": c["start_balance"], "currentBalance": current,
        "columns": cols, "pnlColumn": pnl_col,
        "positions": [{k: r.get(k, "") for k in cols} for r in last],
    }


def build_stock(sh, sid):
    c = CFG["stock"]
    tab = c["tab"] or sh.first_tab(sid)
    header, rows = table(sh.grid(sid, tab, with_format=c["skip_grey_rows"]))
    kept = []
    for rec, cells in rows:
        if c["skip_grey_rows"]:
            filled = [col for txt, col in cells if str(txt).strip()]
            if filled and sum(is_grey(col) for col in filled) * 2 >= len(filled):
                continue
        kept.append(rec)
    ai_col = c["ai_column"]
    cols = c["columns"] or [h for h in header if h != ai_col]
    top = []
    if ai_col:
        top = [{**{k: r.get(k, "") for k in cols[:2]}, "analysis": r[ai_col]}
               for r in kept if r.get(ai_col)][: c["top_n"]]
    elif c["ai_tab"]:
        ah, arows = table(sh.grid(sid, c["ai_tab"]))
        text_col = find_col(ah, None, [r"elemz", r"analys", r"\bai\b", r"\bmi\b"])
        label_col = find_col(ah, None, [r"típus", r"cimke", r"címke", r"ok\b", r"label"])
        date_col = find_col(ah, None, [r"dátum", r"date", r"hét"])
        if date_col and arows:
            latest = arows[-1][0].get(date_col)
            arows = [r for r in arows if r[0].get(date_col) == latest]
        for rec, _ in arows[-c["top_n"]:]:
            item = {k: rec.get(k, "") for k in ah if k not in (text_col, label_col, date_col)}
            item["analysis"] = rec.get(text_col, "")
            if label_col:
                item["label"] = rec.get(label_col, "")
            if item["analysis"]:
                top.append(item)
    return {"sample": False, "updated": NOW, "columns": cols,
            "rows": [{k: r.get(k, "") for k in cols} for r in kept], "top": top}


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
