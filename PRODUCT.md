# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is a mountain sports person (hiking, ski touring, skiing, climbing, biking) who already has a destination in mind and checks the conditions there shortly before leaving: visibility, snow, wind and temperature. They open Sunpeak on their phone, often on the go, look at one or a few places and decide whether to go.

Secondary audiences, confirmed by the product's own pages but not the primary focus:

- People who search for a webcam of a specific town (for example "Webcam Lenzerheide") and land on a town or webcam page.
- People looking for sun above the fog who browse the map without a fixed destination.

## Product Purpose

Sunpeak shows live webcams from all over Switzerland on one map, next to the latest temperature, sunshine and wind measurements. It lets someone see what a place looks like right now before they set off.

Success means the product grows: more people find it, mainly through search, and come back before each tour. Reach through SEO is an explicit goal.

## Positioning

- **Everything on one map.** Webcam images and ten-minute measurements sit side by side instead of on separate sites.
- **Real images instead of a forecast.** Sunpeak shows what is there now. It makes no predictions and runs no models.
- **Curated and free of ads.** The webcams are collected by hand, the code is open source, there are no accounts.

## Operating Context

- Used mostly on a phone, also installed to the home screen (web app manifest, portrait, fullscreen, iOS splash screens). Desktop is supported.
- Typical moment: the evening before or the morning of a tour, often with little time and sometimes with a weak connection.
- Entry points: the map (`/de`, `/en`), a webcam page (`/webcams/<slug>`), a town page (`/webcams/in/<town>`), the list of all webcams (`/webcams`), and shared links that open a webcam on the map.
- Data refreshes on its own every ten minutes and when the user comes back to the app. A manual refresh confirms with the measurement time.

## Capabilities and Constraints

Capabilities:

- Interactive map of Switzerland with toggleable layers: webcams, temperature, sunshine, gusts.
- Webcams whose thumbnails would cover each other share one thumbnail with their number. A tap on it zooms in until they stand apart, or lists them where they share a spot.
- Webcam overlay with the full image, altitude, the readings of the nearest weather station (temperature, gusts, sunshine, measurement time), share link and a link to the webcam's own website.
- Weather station details: temperature, gusts with direction, sunshine minutes out of the last ten, measurement time.
- Minimum altitude filter, plus an estimated fog boundary or inversion hint. The filter step that shows only places above it is marked, and webcams below the fog boundary are drawn smaller.
- Search for webcams and towns that offers the last five viewed ones while it is empty (kept in the browser only), and a "show my location" control.
- Indexable pages per webcam and per town with hreflang, Open Graph and schema.org data, all listed in the sitemap.
- German (default, Swiss Standard German) and English.

Constraints:

- Switzerland only. Webcams come from a manually curated Google Sheet.
- Weather data is the MeteoSwiss ten-minute measurement set. Altitudes and map tiles come from swisstopo. Sunpeak shows measurements, never forecasts.
- Webcam images load directly from their public addresses, so an image can be missing or slow. A failed source keeps its previous values and the user is told.
- No user accounts, no ads.
- The map runs on Leaflet with MapLibre vector tiles and a raster fallback without WebGL.

Terminology: Webcam, Ort (town), Wetterstation, Böen (gusts), Nebelgrenze (fog boundary), m ü. M. (metres above sea level).

Undecided:

- Monetisation or partnerships are conceivable later. Nothing is decided, and the product is free of ads today.

## Brand Commitments

- Name: Sunpeak, shown as "Sunpeak App" in page titles. Domain: sunpeak.app.
- Voice: informal and direct, addresses the user as "du" in German, short sentences, Swiss spelling (ss instead of ß). Claim: "Finde heraus, wo heute die Sonne scheint."
- Open source under the MIT license.
- Assets: logo (`src/components/logo.tsx`), app icons and splash screens (`public/`), Open Graph image (`public/sunpeak-open-graph.jpg`).

## Evidence on Hand

- Real, live content: the curated webcams, MeteoSwiss measurements, swisstopo altitudes and map.
- All UI copy in both languages: `src/messages/de.ts`, `src/messages/en.ts`.
- Data source attribution and the info page copy: `src/app/[locale]/info/page.tsx`.
- Not on hand: testimonials, usage figures, press, partner logos. Future work must not invent them.

## Product Principles

1. **Show what is there now.** A live image and a fresh measurement beat any summary. Always say how old the data is.
2. **Answer the go or no-go question fast.** The user has a destination and little time. The shortest path from opening the app to seeing that place wins.
3. **The phone outdoors is the default.** One hand, bright light, patchy connection. Desktop follows.
4. **Every place is a front door.** Webcam and town pages must work on their own for someone arriving from search, and lead to the map.
5. **Stay honest about the data.** Name the sources, show failures, never fill gaps with guesses.
