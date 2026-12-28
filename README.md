# AttireSense — Luxury Fashion Intelligence & Royal Couture Platform

[![Live Flagship](https://img.shields.io/badge/Vercel-Live_Flagship-000000?style=flat-square&logo=vercel&logoColor=c9a227)](https://attiresense.vercel.app)
[![Curated Studio](https://img.shields.io/badge/Studio-White_%26_Ivory_AI-FAF8F5?style=flat-square&labelColor=030305)](https://attiresense.vercel.app/studio)
[![Royal Store](https://img.shields.io/badge/Store-18_SKU_INR_(%E2%82%B9)-c9a227?style=flat-square&labelColor=030305)](https://attiresense.vercel.app/store)
[![Stack](https://img.shields.io/badge/Architecture-Zero--Build_ES6_%2B_CSS3-030305?style=flat-square)](https://github.com/oindrilaverse/THE-ATTIRE-SENSE)

**AttireSense** is a three-page agentic fashion intelligence & Indian Royal e-commerce storefront engineered in modular ES6 JavaScript, hardware-accelerated CSS3, and HTML5 Canvas—pairing a scroll-driven FPV architectural castle walkthrough (`/`), a live Open-Meteo biometric styling & downloadable wellness lab (`/studio`), and an INR (`₹`) Couture Vault (`/store`) synced through shared browser state.

---

## Live Production Entrypoints

| Experience | Clean URL | Purpose |
|---|---|---|
| **Flagship Entrance & Glass Castle FPV Tour** | https://attiresense.vercel.app/ | `bgvideo.mp4` hero, 100vh `#stardustBridge`, 6-beat FPV flight (`Cutaway` → `Suites 01–04` → `SKY`), spatial Suite 03 dome popovers, and `#vaultShowcase` vitrines. |
| **AI Curated Look & Wellness Studio** | https://attiresense.vercel.app/studio | White & Warm Ivory diagnostic lookbook, Open-Meteo city/GPS weather sync, biometric size prediction, 5-axis Fabric & Climate Wellness Chart, and 1200×1600 PNG + PDF export. |
| **Gen-Z Royal Couture & Saree Vault (`₹`)** | https://attiresense.vercel.app/store | 18-SKU Indian royal & contemporary catalog priced in INR (`₹`) with Fit-Profile auto size pre-selection, category/price/wishlist filters, Quick-View modal, and 15% Capsule Bundle cart drawer. |

---

## System Architecture

```mermaid
flowchart TD
    subgraph ClientPages["Multi-Page Static Entrypoints (Vercel cleanUrls + GitHub Pages)"]
        Home["index.html (Flagship + 6-Beat FPV Castle + Glass Vault)"]
        Studio["studio.html (White/Ivory Lookbook + Wellness Studio)"]
        Store["store.html (18-SKU Royal Couture Vault in INR)"]
    end

    subgraph VisualRuntime["60fps Rendering & Telemetry Layer"]
        Stardust["goldDustCanvas.js (Interactive Particle Physics + Converge/Ascend Modes)"]
        DroneFPV["droneFlight.js (requestAnimationFrame Lerp 0.068 + Keyboard Nav + Suite 03 Hotspots)"]
        Cursor["droneCursor.js (Micro-Drone Reticle + Pooled 10-Spark Trail)"]
        Nav["sharedNav.js (2px Scroll Hairline + INR Bag Drawer + B2B Modal)"]
    end

    subgraph Intelligence["Biometric, Visual & Weather Synthesis"]
        FitEngine["fitStudio.js (Height/Weight/BodyShape Size Predictor)"]
        Intent["intentParser.js (Zero-Dependency NLP + Canvas RGB/Hex Extractor)"]
        WeatherAPI["Open-Meteo Forecast & Geocoding APIs (8s AbortController Timeout)"]
        GeminiOpt["Optional Gemini 2.5 Flash Session Mode (sessionStorage Key Only)"]
    end

    subgraph Persistence["Browser Local Persistence (Synced Across All 3 Pages)"]
        FitStore["localStorage: attiresense_fit_profile_v1"]
        WishStore["localStorage: attiresense_wishlist_v1"]
        BagStore["localStorage: attiresense_bag_inr_v1"]
    end

    Home --> Stardust
    Home --> DroneFPV
    Home --> Cursor
    Home --> Nav
    Studio --> Stardust
    Studio --> Nav
    Store --> Stardust
    Store --> Nav

    Studio --> FitEngine
    Studio --> Intent
    Studio --> WeatherAPI
    Studio -. "Optional Session Key" .-> GeminiOpt

    FitEngine <--> FitStore
    DroneFPV <--> FitStore
    Store <--> FitStore

    DroneFPV <--> WishStore
    Store <--> WishStore
    Nav <--> WishStore

    Nav <--> BagStore
    DroneFPV <--> BagStore
    Store <--> BagStore
```

---

## Key Engineering Decisions & Tradeoffs

1. **Zero-Bundle ES6 Modules + `requestAnimationFrame` Lerp Over WebGL / React SSR**
   - *Decision:* Built the 6-beat FPV Glass Castle fly-through (`js/droneFlight.js`), micro-drone cursor (`js/droneCursor.js`), and `#goldDustCanvas` (`js/goldDustCanvas.js`) directly on native browser APIs (`transform: translate3d / scale`, `clip-path`, `requestAnimationFrame` with `0.068` spring damping) paired with native `1344×756` 16:9 architectural plates.
   - *Tradeoff:* Avoids ~400 KB+ Three.js/framework hydration overhead and keeps Vercel & GitHub Pages cold loads instant (`< 1.5s` static build), at the cost of fixed camera axes between discrete architectural plates rather than free 6-DOF mesh orbits.

2. **Aspect-Locked Spatial Hotspots (`Suite 03`)**
   - *Decision:* Wrapped every full-bleed plate inside `.drone-cover-frame` (`width: max(100vw, calc(100vh * 16 / 9)); height: max(100vh, calc(100vw * 9 / 16))`) so percentage-anchored gold rings (`left: X%`, `top: Y%`) remain pixel-locked to the sarees inside the glass domes even during viewport resizing and gimbal tilt.

3. **Graceful Offline Fallbacks & Timeout Hygiene**
   - *Decision:* External network calls in `js/fitStudio.js` (`Open-Meteo` geocoding/forecast and optional `Gemini 2.5 Flash` session enrichment) use an `AbortController`-backed `fetchWithTimeout` helper (`8s`–`10s`), fenced-JSON cleanup, and deterministic Edge Heuristic fallbacks (`js/intentParser.js`) so the studio remains responsive offline or without an API key.
   - *State Safety:* `localStorage` readers (`loadFitProfile`, `loadWishlist`, `loadInitialCart`) validate JSON arrays/objects and filter malformed cart entries to prevent `NaN` totals.

4. **Accessibility & Reduced Motion (`a11y`)**
   - Keyboard waypoint navigation (`ArrowUp` / `ArrowDown` and `Ctrl`/`Cmd + ArrowUp/ArrowDown`) with `aria-pressed` & `aria-current="step"` states across the right-edge rail and Suite 03 hotspots.
   - Full `@media (prefers-reduced-motion: reduce)` CSS overrides + JS animation short-circuits disable continuous hover float, reticle trails, and smooth-scroll parallax automatically.

---

## Performance & QA Checklist

- [x] **Zero-Build Clean URL Routing (`vercel.json`):** `"cleanUrls": true` serves `/` (`index.html`), `/studio` (`studio.html`), and `/store` (`store.html`) directly while maintaining relative paths compatible with GitHub Pages.
- [x] **Native Asset Integrity:** Native `1344×756` Glass Castle WebPs (`assets/castle/*.webp`, compressed 88% to ~75–221 KB each for instant decode) and 4:5 dark-studio SKU PNGs (`assets/products/*.png`) verified `HTTP 200` with SVG fallback guards (`PRODUCT_FALLBACK_IMAGE`).
- [x] **Cross-Page Browser Audit (`1440×900`):** Verified `0` console errors, `0` HTTP 4xx/5xx responses, `0` horizontal overflow (`scrollWidth <= innerWidth`), `#asScrollProgress` (`2px`) rendering, Suite 03 spatial add-to-bag, and Studio `1200×1600` PNG export.

---

## Repository Structure

```text
THE-ATTIRE-SENSE/
├── index.html                  # Flagship entrance, Stardust Bridge, 6-beat FPV Castle & Glass Vault
├── studio.html                 # White & Warm Ivory Curated Lookbook & Climate Wellness Studio
├── store.html                  # 18-SKU Gen-Z Indian Royal & Saree Store (INR ₹)
├── vercel.json                 # Static cleanUrls routing config
├── css/
│   ├── command-center.css      # Shared navbar, scroll hairline, Studio Ivory shell, Store & Cart Drawer
│   └── drone-flight.css        # #stardustBridge, 85/15 jet-black FPV flight, Suite 03 domes & Vault Pedestals
├── js/
│   ├── homePage.js             # Flagship controller + Vault Pedestal cart bindings
│   ├── studioPage.js           # Open-Meteo sync, Fit sliders, Wellness telemetry & 1200x1600 PNG exporter
│   ├── storePage.js            # Catalog filter/sort, Quick-View modal & bundle checkout
│   ├── droneFlight.js          # 60fps lerp scroll choreography, keyboard nav & Suite 03 hotspots
│   ├── droneCursor.js          # Ambient micro-drone aperture reticle (desktop pointer only)
│   ├── goldDustCanvas.js       # Interactive canvas stardust with converge/drift/ascend flow modes
│   ├── sharedNav.js            # Top glass navbar, 2px scroll hairline, shared bag mount & B2B modal
│   ├── cartDrawer.js           # INR (₹) cart controller (₹15,000 free shipping + 15% 3-piece bundle)
│   ├── fitStudio.js            # Fit Profile persistence, size prediction, timeout-guarded APIs & Wishlist
│   ├── intentParser.js         # Client-side NLP parser & <canvas> dominant hex color extractor
│   └── catalog.js              # 18-SKU structured couture catalog (INR ₹)
└── assets/
    ├── castle/                 # Native 1344x756 architectural castle plates (Cutaway, Suites 01–04, Finale)
    └── products/               # 4:5 obsidian-studio garment & saree imagery
```

---

## Engineering Roadmap (Optional Serverless Proxy)

While AttireSense currently keeps the optional Gemini API key purely client-side in `sessionStorage` so GitHub Pages requires zero backend, production scaling can introduce a `/api/curate.js` **Vercel Serverless Function** without altering the static frontend:
1. Keep `vercel.json` clean (`"cleanUrls": true`) and place `api/curate.js` alongside the static root so Vercel auto-provisions `/api/curate`.
2. Hold `GEMINI_API_KEY` exclusively in Vercel Project Environment Variables (`env-vars`), enforcing strict JSON schema validation, allowed-origin checks, and sliding-window IP rate limiting (e.g., Upstash Redis or Vercel Firewall WAF rules) before falling back gracefully to `js/intentParser.js` when unconfigured.

---

## License

MIT License — crafted for AttireSense.
