# Night Utility Clash Matrix

Standalone interactive 3D cutaway diorama illustrating **ASCE 38-22 Subsurface Utility Engineering (SUE)** quality levels (`QL-D`, `QL-B`, `QL-A`), APWA 811 surface locate paint vs. hydrovac daylighting potholing, and vertical clearance conflicts when excavating a new 24-in RCP storm drain trench across 5 buried urban utilities.

> **Educational visualization only** — not for SUE certification, 811 locate clearance, or PE sign-off. Always verify subsurface utility locations per state 811 laws, approved SUE plans, and the Engineer of Record.

## Features

- **ASCE 38-22 SUE Quality Levels:** Switch between **QL-D (Records Only, ±1.5 ft)**, **QL-B (811 Surface Paint, ±1.1 ft vertical uncertainty)**, and **QL-A (Hydrovac Potholing, ±0.1 ft)** to watch subsurface uncertainty clouds collapse as circular daylighting shafts expose each crossing pipe.
- **5-Line APWA Utility Matrix:** Red `13.8 kV Electric` duct bank, Orange `Fiber Telecom`, Yellow `6" HP Gas Main`, Blue `12" Water Main`, and Green `15" Sanitary Sewer` crossing a longitudinal `24" RCP` storm drain trench.
- **Physical Strike VFX & Shoring:** Adjust **New 24" RCP Invert Depth**, **Excavation Station**, and **OSHA Shoring & Hangers** to trigger realistic vertical clash visuals (electric arc-flash, pressurized yellow gas plume, or blue water-main geyser) and overhead steel I-beam utility support slings.
- **X-Ray Geological Cutaway:** Toggle **X-Ray Soil** to see cleanly through the front strata wall (asphalt, crushed stone base, urban fill, dense clay) into the trench box, bedding, and laser grade preview.
- **Dual Unit System:** Live **US Customary / SI Metric** toggle (`ft`/`m`).
- **Discreet Video Export:** Press `R` (or click the small footer `Rec` trigger) to run a 16-second automated orbit export in `1:1` or `16:9` at `1080p`, `2K`, or `4K`.

## Local Development

```bash
npm install
npm run dev
```

Build for static hosting (`base: './'`):

```bash
npm run build
npm run preview
```
