# Similar Jijai stuff — symphony

One public face for **Jijai Ladies’** (`जिजाई लेडीज'`): a **Jamstack shop** on GitHub Pages, talking to the **Wi‑Fi order sheet** when you are on the same LAN.

This folder does **not** copy the other repos. Each sibling project keeps its own job. Here we only compose the **unique** piece each one already does.

```
                    GitHub Pages (jijai.store)
                    ┌──────────┬───────────┬──────────┐
                    │  shop    │ supplier  │  admin   │
                    │  /       │ subdomain │ subdomain│
                    └────┬─────┴─────┬─────┴────┬─────┘
                         │ JSON interchange     │ Google / local PIN
                         ▼                      ▼
              orderPreparer on Wi‑Fi     missing-₹ form
              192.168.0.100:5000         lowest of local vs supplier
```

## Hosts

| Host | What |
|------|------|
| **jijai.store** | Mobile shop (this Jamstack) |
| **supplier.jijai.store** | Ask supplier for missing ₹ |
| **admin.jijai.store** | Super-admin (Gmail token **or** local PIN) |
| **order.jijai.store** / LAN `:5000` | Live order preparer (Flask, cart, PDF) |

Same files are served from GitHub Pages **and** from the shop PC over Wi‑Fi (`http://192.168.0.100:5000/shop/`).

## Unique roles (no duplicates)

| Piece | Unique job in the symphony |
|-------|----------------------------|
| **orderPreparer** | Live catalogue, OCR prices, 5% GST cart, merchant PDF, lowest-of-two rates |
| **jijai_labels / a4Labels** | A4 barcode labels, `जिजाई लेडीज'` Marathi shop mark |
| **labelPrintFromPDF** | Saree/dupatta **bill PDF →** printable labels + stock DB |
| **two-ways.in** | Village ↔ suburb *exchange* UX (roles, local-first cart) — idea only |
| **localWifiFileSystem** | LAN mesh: keep files on the origin machine, serve on demand |
| **this folder** | Public ecommerce + hostname split + interchange JSON |

Details: [`roles/`](roles/).

## Interchange

Canonical product JSON: [`interchange/schema.json`](interchange/schema.json)

```bash
python interchange/sync-from-orders.py
# writes docs/data/products.json + docs/media/*_t.jpg
```

Shop load order:

1. If `http://192.168.0.100:5000/api/catalog/wifi` is up → **live Wi‑Fi catalogue**
2. Else snapshot `data/products.json` on GitHub Pages

## Admin login

1. **Gmail (super admin)** — Google Identity token; email must be in `docs/config.json` → `adminEmails`
2. **Local security** — PIN in gitignored `.local-admin` (hash in `docs/config.local.json`, never published)

Set `googleClientId` (OAuth web client for `https://admin.jijai.store` and `https://jijai.store`) then add your Gmail to `adminEmails`.

## GitHub Pages + Namecheap

Repo: `sampada-organization/jijai-store` · Pages from `/docs` · CNAME `jijai.store`

| Type | Host | Value |
|------|------|-------|
| A | `@` | GitHub Pages IPs (`185.199.108–111.153`) |
| CNAME | `www` | `sampada-organization.github.io` |
| CNAME | `admin` | `sampada-organization.github.io` |
| CNAME | `supplier` | `sampada-organization.github.io` |
| A | `order` | this PC `122.183.33.111` (live Flask) |

Until DNS is live, use LAN: `http://192.168.0.100:5000/shop/`
