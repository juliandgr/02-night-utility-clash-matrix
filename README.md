# Utility Clash Matrix — Night Excavation Diorama

Interactive 3D web visualization illustrating conceptual subsurface APWA utility conflicts, tolerance buffer zones, hydrovac potholing shafts, and excavation clash risk beneath a floodlit nighttime urban corridor.

> **Disclaimer:** Conceptual educational visualization only. Not intended for utility locate verification, excavation sign-off, engineering design, or PE certification. Always contact 811, follow project plans, and comply with utility owner requirements.

## Features

- **Nighttime Urban Cutaway Biome:** Matte low-poly Three.js diorama with deep slate-indigo sky, warm portable work-zone light towers, wet asphalt sheen, sidewalk & building massing, falling drizzle streaks, and a toggleable X-ray subsurface cutaway slab.
- **APWA 5-Line Subsurface Matrix:** Color-coded crossing utilities — Fiber (`#F28336`), Gas (`#F5C542`), Electric (`#EF4444`), Pressurized Water (`#3898EC`), and Sanitary Force Main (`#37B86A`) — with adjustable tolerance buffer sleeves and hydrovac pothole shafts.
- **Real-Time 3D Clash Telemetry:** Zero-allocation point-to-segment distance checks from the articulated mini-excavator bucket cutting edge to each pipe's outer surface (`OD/2`), triggering utility-specific hazard plumes on direct strike.
- **Performance & Mobile-First UX:** Cached shadow map (`shadowMap.autoUpdate = false`), capped Retina DPR (`1.5`), zero live-HUD backdrop blurs, loading warm-up screen, click-to-minimize FPS pill, single-row mobile telemetry bar, and compact bottom-sheet controls.
- **US Customary / SI Metric Units:** Live top-bar toggle (`US` / `SI`).
- **Showcase Video Export:** Built-in `MediaRecorder` compositor (`R` shortcut or discreet footer `Rec` trigger) supporting **1:1** / **16:9** at **1080p / 2K / 4K** with hardware-preferred H.264/VP8 encoding.

## Local Development

```bash
npm install
npm run dev
```

Build for static deployment (`base: './'`):

```bash
npm run build
npm run preview
```

## Tech Stack

- Vanilla JavaScript (ES Modules)
- [Three.js](https://threejs.org/) (`WebGLRenderer`, `OrthographicCamera`, `OrbitControls`, `PCFSoftShadowMap`, `ACESFilmicToneMapping`)
- [Vite](https://vite.dev/) (`base: './'`)
