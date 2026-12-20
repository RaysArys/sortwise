# SortWise — Devpost submission (copy-paste ready)

**Track:** Theme Track — Rethinking Waste (submit to this track only)

## Project name

SortWise

## Tagline

Sort household waste in five seconds: search any item, get its category, preparation steps, drop-off point, and impact.

## Description (paste into "About the project")

### What it does

SortWise is a waste-sorting assistant built for Indonesian households. You type the name of any everyday item — a PET bottle, a battery, banana peels, used cooking oil — and SortWise instantly tells you:

- **Which category it belongs to**, using the four streams of Indonesian waste-bank (bank sampah) practice: Organik (organic), Anorganik/Daur Ulang (recyclable), B3 Berbahaya (hazardous), and Residu (residual).
- **How to prepare it** — rinse, flatten, separate, seal — so it is accepted instead of rejected as contaminated.
- **Where to take it** — waste bank, TPS3R, e-waste drop point, municipal hazardous-waste collection, or pharmacy.
- **What difference it makes** — estimated kg diverted and kg CO₂e avoided per item, using stated emission factors based on the US EPA WARM model and IPCC AR6.

Beyond lookup, SortWise turns sorting into a measurable habit: a weekly sorting log (stored locally) powers a dashboard showing kg diverted from landfill, CO₂e avoided, diversion rate, and a day-by-day chart. Colour-coded printable bin labels help the whole family sort consistently. The interface is Indonesian-first with a one-tap English toggle, mobile-first, accessible (labels, contrast, keyboard focus), and works offline after first load — important for households with limited connectivity.

### How we built it

Vanilla HTML/CSS/JavaScript with zero dependencies and no build step. All logic — the 60+ item dataset, bilingual fuzzy search (token scoring + Levenshtein typo tolerance), classification, and impact math — lives in a single pure module (`sortwise-core.js`) that runs identically in the browser and in Node, which let us unit-test it properly: 20 tests with the Node test runner cover dataset integrity, classification, search, impact calculations, and weekly aggregation, all passing. A tiny zero-dependency Node static server (`npm start`) serves the app; any static host works too.

### Challenges we ran into

Indonesian waste practice has local specifics a generic recycling app misses: sachet multilayer film that looks recyclable but is residual, used cooking oil (jelantah) that waste banks actively buy, Tetra Pak accepted only by some waste banks, and B3 rules for batteries, lamps, and medicine. Encoding those nuances — with preparation steps that prevent contamination rejections — was the core design work. We also kept CO₂e factors conservative and clearly labelled as illustrative estimates, with sources cited in the README.

### Accomplishments we're proud of

A complete, tested, offline-capable product in a single build session: 60+ localized items, bilingual typo-tolerant search, a working impact dashboard, and print-ready bin labels — with every number in the app traceable to a stated source or a unit test.

### What we learned

The hardest part of waste sorting is not motivation, it is the five seconds of uncertainty at the bin. Removing that uncertainty — and making the result measurable in kg per week — is what turns good intentions into a habit.

### What's next for SortWise

- Photo recognition so users can snap an item instead of typing.
- A map of nearby bank sampah / TPS3R / e-waste drop points with opening hours and current buy-back prices.
- Household challenges and streaks, plus exportable weekly reports for RT/RW (neighbourhood) waste programs.
- Expanding the dataset with regional items and local-language aliases.

## Theme Track paragraph (paste where the form asks for the waste problem + measurement)

**Waste problem targeted:** Indonesian households generate mixed, unsorted waste because people are unsure which stream an item belongs to. That uncertainty contaminates recyclables (waste banks reject wet or greasy loads), sends hazardous B3 items such as batteries and lamps into regular landfills, and buries organic waste that produces methane. SortWise targets this decision point directly: instant, localized classification with preparation and drop-off guidance for 60+ household items. **How success is measured:** the primary metric is kilograms of waste diverted from landfill per household per week, tracked by the in-app sorting log; secondary metrics are the diversion rate (diverted ÷ total logged kg), estimated CO₂e avoided, and reduced contamination of recyclables. Our pilot target is a household reaching a ≥50% diversion rate within four weeks of consistent logging, up from a near-0% unsorted baseline.

## Built with

HTML, CSS, JavaScript (vanilla), Node.js (static server + test runner), localStorage

## Links to add on Devpost

- **Code repository:** (add your public GitHub repo URL after pushing — see PUSH_INSTRUCTIONS.md)
- **Demo video:** (add your YouTube/Vimeo URL after uploading demo.mp4)
- **Live demo (optional):** serve the repo with any static host (e.g. GitHub Pages) and paste the URL.

## AI disclosure (paste if asked)

Built with AI assistance (Muse Spark) during the Arbiter Hacks V1 event window on 2026-12-20; all code and content were written during the event window and reviewed by the entrant.
