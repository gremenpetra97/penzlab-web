import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_sheets as f

G = {"red": 0.85, "green": 0.85, "blue": 0.85}
W = None


def g(rows, color=None):
    return [[(c, color) for c in r] for r in rows]


class Fake:
    def __init__(self, tabs):
        self.tabs = tabs

    def grid(self, sid, tab, with_format=False):
        if tab not in self.tabs:
            raise KeyError(tab)
        return self.tabs[tab]

    def first_tab(self, sid):
        return next(iter(self.tabs))


BOT2 = ["id", "tipus", "nyitas_ido", "zaras_ido", "irany", "jel", "belepo", "kilepo", "R", "eredmeny_usd", "ok", "tartas_ora", "kock_pct", "raep_sorszam", "egyenleg_utana", "ig_statusz"]


def row(tipus, zar, irany, pnl, bal):
    return ["x", tipus, "2026-11-01", zar, irany, "jel", "3700.5", "3650.2", "1.0", pnl, "TP", "1", "1", "1", bal, ""]


def test_bot_live_only_sorted_balance():
    rows = [BOT2,
            row("élő", "2026-11-13 21:00", "-1", "269.72", "10269.72"),
            row("élő", "2026-11-17 15:30", "-1", "-178.5 (kistoppolt)", "10091.22"),
            row("árnyék", "2026-11-19 17:00", "-1", "0.0", ""),
            row("élő", "2026-11-19 19:45", "-1", "506.45", "12140.51"),
            row("élő", "2026-11-19 15:30", "-1", "530.71", "11634.06"),
            row("élő", "2026-11-25 20:15", "1", "-213.61", "12093.75")]
    b = f.build_bot(Fake({"Lezart": g(rows)}), "id", f.CFG["bots"][1])
    assert b["currentBalance"] == 12093.75
    assert len(b["positions"]) == 5
    assert b["positions"][0]["Zárás"] == "2026-11-25 20:15"
    assert b["positions"][0]["Irány"] == "Long" and b["positions"][1]["Irány"] == "Short"
    assert all("árnyék" not in str(p) for p in b["positions"])
    assert b["pnlColumn"] == "Eredmény ($)"
    assert b["columns"][1] == "Instrumentum"
    assert b["positions"][0]["Instrumentum"] == "Arany"


def test_bot_without_live_rows_keeps_start():
    hdr = ["id", "csop", "strat", "piac", "tipus", "nyitas_ido", "zaras_ido", "irany", "belepo", "kilepo", "R", "eredmeny_usd", "ok", "tartas_ora", "kock_pct", "egyenleg_utana"]
    r = ["x", "kripto", "A", "Bitcoin", "árnyék", "a", "2026-11-22", "-1", "1", "2", "0.9", "0.0", "ok", "168", "0", ""]
    b = f.build_bot(Fake({"Lezart": g([hdr, r])}), "id", f.CFG["bots"][0])
    assert b["currentBalance"] == 10000 and b["positions"] == []
    assert b["columns"][1] == "Instrumentum"


def test_stock_skips_dropped_and_grey():
    hdr = ["Ticker", "Név", "Szektor", "Ország", "Státusz", "Hetek a listán", "Első megjelenés", "Pont (max 7)", "P/E"]
    grid = g([hdr]) + g([["IBEX", "IBEX Ltd", "Tech", "US", "Stabil", "5", "x", "6", "17"]]) \
        + g([["CRCT", "Cricut", "Tech", "US", "Visszatért", "1", "x", "5", "20"]]) \
        + g([["OLD", "Old", "Tech", "US", "Stabil", "1", "x", "5", "1"]], G) \
        + g([["KIESETT CÉGEK"]]) + g([["YALA", "Yalla", "Tech", "UAE", "Kiesett", "4", "x", "4", "7"]], G)
    ai = g([["Dátum", "Ticker", "Cég", "Típus", "Elemzés"],
            ["2026-11-21", "OLDX", "Régi", "Új belépő", "régi szöveg"],
            ["2026-11-28", "IBEX", "IBEX Ltd", "Új belépő", "szöveg 1"],
            ["2026-11-28", "CRCT", "Cricut", "MI szerint a legjobb", "szöveg 2"]])
    d = f.build_stock(Fake({"Lista": grid, "MI elemzés": ai}), "id")
    assert [r["Ticker"] for r in d["rows"]] == ["IBEX", "CRCT"]
    assert d["columns"][1] == "Cég" and "P/E" not in d["columns"]
    assert d["rows"][0]["Pénzlab-pontszám"] == "6/7"
    assert [t["Ticker"] for t in d["top"]] == ["IBEX", "CRCT"]
    assert d["top"][1]["label"] == "MI szerint a legjobb" and "Dátum" not in d["top"][0]


def test_stock_without_ai_tab():
    grid = g([["Ticker", "Név", "Szektor", "Ország", "Státusz", "Hetek a listán", "Pont (max 7)"], ["A", "B", "C", "D", "Új", "1", "5"]])
    d = f.build_stock(Fake({"Lista": grid}), "id")
    assert len(d["rows"]) == 1 and d["top"] == []


def test_to_num():
    assert f.to_num("-178.5 (kistoppolt)") == -178.5
    assert f.to_num("1.234,5") == 1234.5
    assert f.to_num("árnyék") is None


def test_guess_instrument():
    spec = f.CFG["bots"][1]["instrument_from"]
    assert f.guess_instrument({"jel": "Index – Nasdaq"}, spec) == "Nasdaq 100"
    assert f.guess_instrument({"jel": "Index – SP500"}, spec) == "S&P 500"
    assert f.guess_instrument({"jel": "london kitörés", "belepo": "1.0832"}, spec) == "EUR/USD"
    assert f.guess_instrument({"jel": "fibo 61.8", "belepo": "3700.5"}, spec) == "Arany"
    assert f.guess_instrument({"jel": "DAX – kitörő engulfing"}, spec) == "DAX 40"
    assert f.guess_instrument({"jel": "törés 15min"}, spec) == "Arany"


def test_split_warning():
    assert f.split_warning("⚠ nincs\n\nSzöveg") == ("Szöveg", "")
    assert f.split_warning("⚠ nincs (ügylet ellenőrizendő)\n\nSzöveg") == ("Szöveg", "ügylet ellenőrizendő")
    assert f.split_warning("⚠ Magas eladósodottság\n\nSzöveg") == ("Szöveg", "Magas eladósodottság")
    assert f.split_warning("Csak szöveg") == ("Csak szöveg", "")


def test_bot_history():
    rows = [BOT2, row("élő", "2026-11-13 21:00", "-1", "269.72", "10269.72"), row("élő", "2026-11-17 15:30", "-1", "-178.5", "10091.22")]
    b = f.build_bot(Fake({"Lezart": g(rows)}), "id", f.CFG["bots"][1])
    assert [h["b"] for h in b["history"]] == [10000.0, 10269.72, 10091.22]
    assert b["trades"] == 2 and b["wins"] == 1


def test_strip_advice():
    body, _ = f.split_warning("⚠ nincs\n\nJó cég. Új a listán. Javaslat: igen, mert nagy.\n\nMásik bekezdés.")
    assert "Javaslat" not in body and "Jó cég. Új a listán." in body and "Másik bekezdés." in body
