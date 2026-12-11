# GIFT City fund map

Open `app/index.html#map` in a browser, or run `Start-GiftFundFinder.ps1` and open the Fund map route. The GIFT City street map loads from bundled data, including when the app is opened directly or offline. Search for a fund, manager or building, or select a building pin. Choose a fund to see its disclosed material terms, a short sourced brief, its full profile and a Google Maps link.

| Building | Linked funds in snapshot | Pin precision |
|---|---:|---|
| FLEXONE | 8 | Approximate plot position |
| Pragya II | 7 | Filed building coordinates |
| Hiranandani Signature | 2 | Mapped building footprint |
| Pragya Accelerator II | 1 | Approximate plot position |

The numbers count all linked records in the fund snapshot, including projects listed as announced. Five funds without mapped office locations are available in the alternate office list. The pins represent registered or published office buildings. Office and coordinate sources appear in each building panel.

## Map sources and license

The bundled `app/data/gift-streets.js` is a 207-feature derivative of the OpenStreetMap data extract obtained on 11 December 2026. Roads, paths, building footprints, parks and water are rendered from geographic coordinates, and the browser makes no tile requests to draw this layer. The derived street data is available under the Open Data Commons Open Database License 1.0. To rebuild it, download the small bounded [OSM extract](https://api.openstreetmap.org/api/0.6/map?bbox=72.677,23.157,72.691,23.169) and run `python scripts/build-gift-streets.py path/to/map.osm`. [OpenStreetMap copyright and ODbL terms](https://www.openstreetmap.org/copyright)

Pragya II uses the coordinates already cited in the research snapshot. Hiranandani Signature uses a center inside the OSM building footprint. The FLEXONE and Pragya Accelerator II pins are for orientation. Their approximate positions align the GIFT SEZ plot drawing's 15C2 and 15B with the nearby filed Pragya II point and mapped Pragya Phase 1 landmark. Building names and the approximation are visible in the panel, and the Google Maps link can be used for navigation. [Official GIFT SEZ plot drawing](https://api.giftgujarat.in/public/Tenders/EOI%20-%20Retail%20cum%20Entertainment%20Development.pdf#page=29) · [Google Maps URL documentation](https://developers.google.com/maps/documentation/urls/get-started)

## Optional live imagery and AI

CARTO Positron raster tiles remain available via **Live tiles** when configured. The built-in street map shows immediately and remains available if the provider fails. Obtain your own appropriate referrer-restricted key and set `CARTO_BASEMAP_KEY` before running `node scripts/configure-basemap.cjs` locally or building for Vercel. CARTO asks for localhost and public domains to be on separate keys. Restore the default config with the key unset before committing. For a bundled-map-only deployment, set `GIFT_BASEMAP_PROVIDER=grid`. [CARTO API key setup](https://carto.com/basemaps/apikey/) · [CARTO terms](https://carto.com/legal/basemap-terms/)

Each fund opens with a sourced brief that works on every supported browser. Where the browser exposes an available Summarizer API, click **Summarize with AI** or **Enable AI summary** to use the on-device model. The input is the selected fund’s sourced strategy and risks. Fees, minimums and eligibility stay in the source fields. If the model errors, times out or introduces numerical values outside its input, the sourced brief remains available. [Browser Summarizer API](https://developer.chrome.com/docs/ai/summarizer-api)

## Tests

Run `node --test tests/basemap.test.cjs tests/office-map.test.cjs`. Open `tests/basemap-browser.html` in Chromium for the browser checks. The regression page substitutes local fixtures for the optional CARTO images and on-device AI responses. The app can also be opened directly to check the map and cited fund details with no key.

Production asset loading requires the static `app` directory. A public deployment and live authenticated CARTO requests were outside this release verification.
