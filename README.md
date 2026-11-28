# The Séance Index

A museum-style night-archive web app cataloguing **243 claimed channeled entities** — extraterrestrials, ascended masters, archangels, Indian gods & gurus, spirit guides, and nature beings — together with the mediums who claim to speak for them.

Every entry documents a *claim*, not a verified being. Built for cultural and research use.

## Features

- **Procedural WebGL night-sky hero** — FBM cloud bands, twinkling stars, glowing moon (`src/sky.js`), with a CSS poster fallback.
- **Opening announcement modal** — frames the archive and states the epistemic caveat up front.
- **Transmission marquee** — infinite ticker of all 243 entity names.
- **Orders of Being** — the 8 categories as an index list with counts and glyphs.
- **The Constellation** — SVG star map: 243 entity-stars in 8 clusters tethered to clickable order hubs.
- **Chronology** — timeline scatter of when each channeling era began (Ancient traditions → 2025).
- **Decade Heat Map** — new voices per decade by order (gold ramp).
- **The Markets** — platform bars (YouTube, sites/blogs, books, events, TV, séance records, Gaia).
- **Accumulation** — cumulative catalogue curve with milestone markers.
- **Registry** — live search, category chips, sortable columns, empty state; card view on mobile.
- **Field notes** — method, evidentiary standing, recurring themes, principal archives.

## Mobile-first

Slide-in nav drawer, collapsible filter drawer, card-view registry, charts scroll within frames. No page-level horizontal scroll at 375px.

## Stack

Vanilla HTML/CSS/JS. No build step. Open `index.html` or serve statically:

```
python3 -m http.server 8000
```

## Data

`src/data.js` holds the registry (243 entries: entity, order, claimed nature, channeler/medium, era, platforms, start year, decade).

## Disclaimer

Channeling and mediumship have not been validated under controlled conditions. This site catalogues claims and their public footprint; it does not assert that any listed entity exists.
