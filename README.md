# SortWise ♻️

**A waste-sorting assistant for Indonesian households** — built for Arbiter Hacks V1, Theme Track: *Rethinking Waste*.

SortWise answers the question every household asks at the bin: *"Where does this go?"* Search any of 60+ common Indonesian household waste items and get its category, how to prepare it, where to take it, and the impact of diverting it — then log your sorting and watch your weekly diversion add up.

## The problem

Indonesia generates roughly 68 million tonnes of waste per year, and the majority still ends up in landfills (TPA) unsorted. The bottleneck is rarely willingness — it is uncertainty at the bin. Households don't know whether a sachet, a battery, or used cooking oil is recyclable, hazardous, or residual, so everything gets mixed. Mixed waste contaminates recyclables (waste banks reject wet/greasy loads), sends hazardous B3 waste into regular landfills, and buries organic waste that generates methane.

SortWise removes the uncertainty in under five seconds per item, and turns sorting into a measurable habit.

## Features

- **Instant classification** — 60+ Indonesian household items mapped to the four categories used in Indonesian waste-bank practice: **Organik** (organic), **Anorganik / Daur Ulang** (recyclable), **B3 Berbahaya** (hazardous), **Residu** (residual).
- **Fuzzy bilingual search** — Indonesian and English names plus aliases, typo-tolerant (Levenshtein), with category filter chips.
- **Actionable guidance per item** — preparation steps (rinse, flatten, separate), where to take it (bank sampah, TPS3R, e-waste drop point, hazardous collection, pharmacy), and anti-contamination tips.
- **Impact estimates** — kg diverted and kg CO₂e avoided per item, using stated emission factors (see below).
- **Weekly sorting log** — stored locally (localStorage), with a dashboard: kg diverted this week, CO₂e avoided, diversion rate, and a Mon–Sun bar chart.
- **Printable bin labels** — colour-coded labels for home bins so the whole family sorts consistently.
- **Bilingual UI** — Indonesian primary, one-tap English toggle.
- **Zero dependencies, offline-friendly** — vanilla HTML/CSS/JS; works after first load with no network.

## How to run

```bash
npm start          # serves at http://localhost:8080
# or: node server.js 3000
# or: python3 -m http.server 8080
```

Then open the URL in any browser. No build step, no install needed (Node is only used for the optional static server and tests).

## Tests

```bash
npm test           # node --test — 20 tests, all passing
```

Tests cover dataset integrity (60+ items, valid categories/materials, unique IDs), classification, bilingual + typo-tolerant search, impact math (diverted kg, CO₂e, diversion rate), and weekly bucketing.

## Architecture

| File | Role |
|---|---|
| `index.html` | Page structure (search, detail, dashboard, labels) |
| `styles.css` | Mobile-first, accessible styling + print rules for labels |
| `app.js` | UI wiring: rendering, i18n (ID/EN), localStorage log |
| `sortwise-core.js` | Pure logic + dataset: categories, items, fuzzy search, classification, impact math. Runs in browser and Node. |
| `test/sortwise.test.js` | Node test-runner suite for the core module |
| `server.js` | Tiny zero-dependency static server |

Keeping all logic in `sortwise-core.js` means the classification and impact math are unit-testable without a browser.

## Impact factors & sources

Avoided-emission factors (kg CO₂e avoided per kg diverted from landfill) are conservative mid-range estimates consistent with:

- **US EPA WARM model** (Waste Reduction Model) — recycling vs. landfilling emission differentials by material.
- **IPCC AR6, Chapter 10 (Waste)** — avoided landfill methane from organic diversion via composting.

| Material | kg CO₂e avoided / kg |
|---|---|
| Aluminium | 9.0 |
| Paper / cardboard | 3.0 |
| Textile | 3.0 |
| E-waste | 2.0 |
| Steel | 1.8 |
| Plastic | 1.5 |
| Organic (composting) | 0.5 |
| Glass | 0.3 |
| Hazardous / residual | 0.0 (diverted for safety, not counted as CO₂e savings) |

These are **illustrative estimates for household motivation**, not certified carbon accounting. Item weights are typical per-item averages.

## How success is measured

- **Primary metric:** kg of waste diverted from landfill per household per week (tracked in-app by the sorting log).
- **Secondary:** diversion rate (diverted ÷ total logged kg), contamination reduction (share of recyclables rejected by waste banks — target: fewer rejections as preparation guidance is followed), and CO₂e avoided (estimate).
- **Pilot target:** a household logging consistently for 4 weeks should reach a ≥50% diversion rate, vs. the typical unsorted baseline near 0%.

## AI disclosure

This project was built with AI assistance (Muse Spark) during the Arbiter Hacks V1 event window on 2026-12-20. All code, dataset entries, and documentation were written during the event window. The entrant reviewed and approved the final submission.

## License

MIT
