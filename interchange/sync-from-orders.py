#!/usr/bin/env python3
"""Pull orderPreparer SQLite → Jamstack docs/data/products.json + thumbs."""
from __future__ import annotations

import json
import shutil
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
ORDERS = Path(__file__).resolve().parents[2] / "orderPreparer"
DB = ORDERS / "data" / "orders.db"
DATA = ORDERS / "data"


def num(v) -> float:
    try:
        s = "".join(ch for ch in str(v or "").replace(",", "") if ch.isdigit() or ch in ".-")
        n = float(s) if s else 0.0
        return n if n == n else 0.0
    except Exception:
        return 0.0


def fmt(n: float) -> str:
    if n <= 0:
        return ""
    if abs(n - round(n)) < 1e-9:
        return str(int(round(n)))
    return f"{n:.2f}"


def lowest(local, supplier) -> tuple[str, str]:
    loc, sup = num(local), num(supplier)
    vals = []
    if loc > 0:
        vals.append(("local", loc))
    if sup > 0:
        vals.append(("supplier", sup))
    if not vals:
        return "", "missing"
    if len(vals) == 1:
        return fmt(vals[0][1]), vals[0][0]
    a, b = vals[0][1], vals[1][1]
    if abs(a - b) < 0.005:
        return fmt(a), "same"
    winner = min(vals, key=lambda x: x[1])
    return fmt(winner[1]), "lowest"


def main() -> int:
    if not DB.exists():
        print("no orders.db at", DB, file=sys.stderr)
        return 1
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    order = conn.execute("SELECT id, title FROM orders ORDER BY updated_at DESC LIMIT 1").fetchone()
    if not order:
        print("no order", file=sys.stderr)
        return 1
    rows = conn.execute(
        "SELECT * FROM items WHERE order_id=? ORDER BY sort_order, created_at",
        (order["id"],),
    ).fetchall()
    media = DOCS / "media"
    media.mkdir(parents=True, exist_ok=True)
    out = []
    copied = 0
    for r in rows:
        keys = r.keys()
        loc = r["price"] or ""
        sup = r["supplier_price"] if "supplier_price" in keys else ""
        eff, src = lowest(loc, sup)
        rel = ""
        thumb = r["thumb_path"] if "thumb_path" in keys else None
        full = r["image_path"]
        src_img = None
        if thumb and (DATA / thumb).exists():
            src_img = DATA / thumb
        elif full and (DATA / full).exists():
            src_img = DATA / full
        if src_img:
            dest = media / f"{r['id']}_t.jpg"
            shutil.copy2(src_img, dest)
            rel = f"media/{r['id']}_t.jpg"
            copied += 1
        out.append(
            {
                "id": r["id"],
                "sku": r["name"] or "",
                "name": r["name"] or "",
                "category": r["category"] or "other",
                "localPrice": str(loc or ""),
                "supplierPrice": str(sup or ""),
                "effectivePrice": eff,
                "priceSource": src,
                "setSize": int(r["set_size"]) if "set_size" in keys and r["set_size"] else 1,
                "image": rel,
                "wifiUrl": f"/api/orders/{order['id']}/items/{r['id']}/image?v=thumb",
                "supplierUrl": (r["supplier_url"] if "supplier_url" in keys else "") or "",
                "source": "orderPreparer",
            }
        )
    payload = {
        "orderId": order["id"],
        "title": order["title"],
        "gst": 0.05,
        "count": len(out),
        "missing": sum(1 for p in out if not p["effectivePrice"]),
        "items": out,
    }
    dest = DOCS / "data" / "products.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print("wrote", dest, "items", len(out), "thumbs", copied, "missing", payload["missing"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
