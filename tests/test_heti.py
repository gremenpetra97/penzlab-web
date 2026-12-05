import sys
from datetime import date
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import heti_adatok as h

CFG = {"name": "Kereskedő robot 2", "start_balance": 10000, "balance_column": "egyenleg_utana",
       "pnl_column": "eredmeny_usd", "value_maps": {"irany": {"1": "Long", "-1": "Short"}}}


def rec(z, pnl, bal="", piac="Arany", irany="-1"):
    return {"zaras_ido": z, "eredmeny_usd": pnl, "egyenleg_utana": bal, "piac": piac, "irany": irany}


def test_week_and_label():
    assert h.last_sunday(date(2026, 12, 6)) == date(2026, 12, 6)
    assert h.last_sunday(date(2026, 12, 2)) == date(2026, 11, 29)
    mon, sun = h.week_of(date(2026, 11, 29))
    assert mon == date(2026, 11, 23)
    assert h.period_label(mon, sun) == "nov. 23. – nov. 29."


def test_bot_week_curve_from_balance_and_pnl():
    recs = [rec("2026-11-20 10:00", "500", "10500"),
            rec("2026-11-23 09:00", "-200", "10300", irany="1"),
            rec("2026-11-29 23:59", "100 (tp)", ""),  # nincs egyenleg: előzőből számolja
            rec("2026-11-30 08:00", "999", "11399")]  # már a következő hét
    b = h.bot_week(recs, CFG, date(2026, 11, 23), date(2026, 11, 29))
    assert b["het_eleji"] == 10500 and b["het_vegi"] == 10400
    assert b["gorbe"] == [10500, 10300, 10400]
    assert b["heti_usd"] == -100 and b["nyero"] == 1
    assert b["kotesek"][0]["irany"] == "Long"
    assert b["indulas_ota_pct"] == 4.0


def test_bot_week_empty():
    b = h.bot_week([rec("2026-11-20 10:00", "500", "10500")], CFG, date(2026, 11, 23), date(2026, 11, 29))
    assert b["kotesek"] == [] and b["gorbe"] == [10500] and b["heti_pct"] == 0


def test_weeks_between():
    import heti_osszes as o
    assert o.weeks_between(date(2026, 11, 4), date(2026, 11, 29)) == [
        date(2026, 11, 8), date(2026, 11, 15), date(2026, 11, 22), date(2026, 11, 29)]
    assert o.weeks_between(date(2026, 11, 29), date(2026, 11, 29)) == [date(2026, 11, 29)]
