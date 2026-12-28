"""Build a compact, dictionary-indexed JSON snapshot from the approved Agmarknet CSV.

This script intentionally preserves all 17,092 rows and flags extreme price outliers
(< 10 or > 50,000) rather than silently deleting them. It does NOT train a forecasting
model because a 1-day snapshot has no multi-day history for chronological splitting.
"""

from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
INPUT_CSV = ROOT / "backend" / "datasets" / "9ef84268-d588-465a-a308-a864a43d0070.csv"
OUTPUT_JSON = ROOT / "frontend" / "api" / "_market_snapshot.json"


def build_snapshot() -> dict:
    if not INPUT_CSV.exists():
        raise FileNotFoundError(f"Expected CSV not found: {INPUT_CSV}")

    tables: dict[str, list[str]] = {
        "states": [],
        "districts": [],
        "markets": [],
        "commodities": [],
        "varieties": [],
        "grades": [],
    }
    lookups: dict[str, dict[str, int]] = {k: {} for k in tables}

    def intern(bucket: str, value: str) -> int:
        clean = value.strip()
        idx = lookups[bucket].get(clean)
        if idx is None:
            idx = len(tables[bucket])
            lookups[bucket][clean] = idx
            tables[bucket].append(clean)
        return idx

    rows_packed: list[list[int | float]] = []
    dates: set[str] = set()
    outliers_flagged = 0

    with INPUT_CSV.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            date_str = (row.get("Arrival_Date") or "").strip()
            if date_str:
                dates.add(date_str)
            min_p = float(row["Min_x0020_Price"])
            max_p = float(row["Max_x0020_Price"])
            modal_p = float(row["Modal_x0020_Price"])
            is_outlier = 1 if (modal_p < 10 or modal_p > 50000) else 0
            outliers_flagged += is_outlier

            rows_packed.append(
                [
                    intern("states", row["State"]),
                    intern("districts", row["District"]),
                    intern("markets", row["Market"]),
                    intern("commodities", row["Commodity"]),
                    intern("varieties", row["Variety"]),
                    intern("grades", row["Grade"]),
                    round(min_p, 2),
                    round(max_p, 2),
                    round(modal_p, 2),
                    is_outlier,
                ]
            )

    sorted_dates = sorted(dates)
    snapshot = {
        "source": "Agmarknet via data.gov.in",
        "arrival_date": sorted_dates[-1] if sorted_dates else None,
        "dates": sorted_dates,
        "snapshot_only": True,
        "total_rows": len(rows_packed),
        "outliers_flagged": outliers_flagged,
        "states": tables["states"],
        "districts": tables["districts"],
        "markets": tables["markets"],
        "commodities": tables["commodities"],
        "varieties": tables["varieties"],
        "grades": tables["grades"],
        # [stateIdx, districtIdx, marketIdx, commodityIdx, varietyIdx, gradeIdx, min, max, modal, isOutlier]
        "rows": rows_packed,
    }

    OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON.write_text(json.dumps(snapshot, separators=(",", ":")), encoding="utf-8")
    return snapshot


if __name__ == "__main__":
    snap = build_snapshot()
    size_kb = OUTPUT_JSON.stat().st_size / 1024
    print(
        f"Built {OUTPUT_JSON.name}: {size_kb:.1f} KB | "
        f"rows={snap['total_rows']} | states={len(snap['states'])} | "
        f"districts={len(snap['districts'])} | markets={len(snap['markets'])} | "
        f"commodities={len(snap['commodities'])} | date={snap['arrival_date']} | "
        f"outliers={snap['outliers_flagged']}"
    )
