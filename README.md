# GIFT Fund Finder

GIFT Fund Finder is a research prototype for comparing GIFT IFSC funds against a defined resident Indian investor profile. It combines office geographies with source-backed fund disclosures and an auditable suitability screen.

## Try it

1. Download the repository and open `app/index.html` in a browser. The fund data and city street map are included.
2. Open **Fund map**, select **FLEXONE**, then select **HDFC International – Developed Markets Equity Fund**. The panel links the fee and eligibility fields to disclosures and offers the full fund profile and Google Maps.
3. Use **Compare funds** or **Investor suitability**. The investment memo states the default assumptions and why HDFC advances to diligence.

For a local web server on Windows, run `.Start-GiftFundFinder.ps1` with Python 3 installed. [One-page committee memo](submission/INVESTMENT_MEMO.pdf) · [Map setup and sources](BASEMAP.md)

## What works

| Area | Implementation |
| --- | --- |
| Geographic discovery | Bundled OpenStreetMap street map, four clickable building clusters and 18 linked fund records. Two pins are approximate plot locations. |
| Fund research | 23 scheme and product records across 11 FMEs, with source citations for disclosed fields. Filtered screening, comparison and full fund profiles. |
| Suitability | Filters for residency, budget, exposure and liquidity, followed by an explainable weighted screen. Missing terms or histories limit the score and evidence coverage. |
| AI and evidence | On supported browsers, on-device AI summarizes strategy and risk. Fees, minimums and eligibility remain in cited fields, with an extractive brief available on every supported browser. |
| Memo | Profile-specific committee recommendation and alternative set, with dated returns and fee-basis distinctions. |

## What remains open

- **Coverage.** The dataset is a curated 11 December 2026 snapshot, with five research records lacking standalone building pins and no scheduled ingestion or update service. Announced funds are labeled.
- **Return comparisons.** Short histories, different reporting windows and mixed tax and fee bases limit risk-adjusted comparisons. The screen reports how much of the criterion weight is actually supported.
- **Diligence.** Confirm current subscription and redemption terms, scheme-specific taxes, bank FX costs and LRS headroom with the fund or remittance provider.
- **Operations.** The repository is runnable locally. Public hosting and authenticated live CARTO tiles are unverified. The bundled street layer requires neither. On-device summaries depend on browser and model availability.

## Reproduce and verify

- `python research/build_snapshot.py` rebuilds the CSV, JSON, SQLite and browser snapshot from curated observations.
- `python scripts/build-gift-streets.py path/to/map.osm` regenerates the bundled map from the bounded OpenStreetMap extract linked in [BASEMAP.md](BASEMAP.md).
- `python scripts/build-investment-memo.py` rebuilds the memo from Markdown. It uses ReportLab.
- `node --test tests/basemap.test.cjs tests/office-map.test.cjs` runs nine automated checks. Open `tests/basemap-browser.html` in Chromium for the 28 browser regression assertions. The optional provider paths use local fixtures. The actual map and on-device AI brief were also checked in Chrome.
