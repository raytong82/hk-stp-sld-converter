# HK STP Circuit Diagram → Single Line Diagram (SLD) Converter

An interactive electrical engineering web app for converting **Hong Kong Sewage Treatment Plant (HK STP)** multi-line circuit diagrams into standardized **IEC 60617 Single Line Diagrams (SLDs)** following Hong Kong **Drainage Services Department (DSD)**, **EMSD Code of Practice (CoP)** for the Electricity (Wiring) Regulations (Cap. 406E), and **BS 7671** conventions.

- **Repository:** https://github.com/raytong82/hk-stp-sld-converter
- **Live Demo:** _Deploying to Vercel_
- **Docs:** [AGENTS.md](./AGENTS.md) · [CONTRIBUTING.md](./CONTRIBUTING.md) · [PROGRESS.md](./PROGRESS.md)

## Features

### 1. Hybrid Input Workflow
- **Built-in HK STP Presets (Works Offline):** 4 realistic Hong Kong sewage treatment plant electrical boards:
  1. **Sha Tin STW — Inlet Works & Raw Sewage Pump Station MCC** (`11kV/380V 1250kVA TX`, single 2000A bus, VSD & Soft Starter raw sewage pumps, bar screens, grit classifier, odour scrubber)
  2. **Stonecutters Island STW — Biological Treatment Aeration Blower Substation** (Dual `1600kVA TX` split-bus with `2500A` Castell-interlocked bus coupler, 250kW turbo blowers, RAS/WAS pumps, mixers, detuned 7% capacitor banks)
  3. **Tai Po STW — Essential Services MSB (Standby Diesel Generator & ATS)** (`1600kVA` normal + `1250kVA` standby generator, `2000A` 4P motorized ATS, storm bypass pump, fire sprinkler pump, SCADA UPS, dosing skid, spare)
  4. **Shek Wu Hui EPP — Sludge Dewatering & UV Disinfection Plant MCC** (`1000kVA TX`, 1600A bus, dewatering centrifuges, sludge feed & polymer dosing, UV reactor banks, final effluent pump, Ex-d biogas scrubber)
- **Interactive Circuit & Netlist JSON Editor:** Inspect the BS 7671 harmonized multi-line 3-phase power + control ladder diagram (`L1` Brown, `L2` Black, `L3` Grey, `N` Blue, `PE` Green/Yellow), edit metadata, sources, bus topology, and feeders in-form, or paste/edit raw JSON with live Zod validation.
- **Optional AI Vision Schematic Upload (`POST /api/analyze`):** Upload PNG, JPEG, WebP, or PDF circuit diagrams using **Gemini 2.5 Flash** (images & PDF) or **OpenAI GPT-4o** (images) with either a per-request BYOK API key or server environment variables. Also includes an **Offline Sample Scan Demo** so anyone can test the extraction flow without a key.

### 2. Deterministic Conversion & EMSD CoP Checks
- Collapses multi-line conductors (`3P` → `///`, `3P+N` → `////`, `1P+N` → `//`) and abstracts control ladders (`24VDC`/`110VAC`/`220VAC`, Local/Remote/SCADA, E-Stop, PLC I/O) into clean IEC 60617 SLD symbols.
- Calculates per-feeder Full Load Current (FLC), apparent power (kVA), diversity/standby-adjusted maximum demand, transformer/source utilization %, and busbar loading %.
- Runs automated **EMSD CoP / BS 7671 / CLP-HKE Supply Rule** checks:
  - `EMSD-01` Breaker vs FLC sizing
  - `EMSD-02` Busbar ampacity vs maximum demand
  - `EMSD-03` Source / transformer utilization thresholds (80% warning / 100% error)
  - `EMSD-04` Harmonic mitigation note for VSD drives ≥75 kW
  - `EMSD-05` ATS / Bus-Coupler interlock specification check
  - `EMSD-06` Earthing system & LV MCC fault rating check

### 3. CAD-Style Engineering Exports
- **SVG Vector:** Standalone inline-attribute `.svg` with IEC 60617 legend and HK DSD title block.
- **PNG High-DPI:** 2× high-resolution raster drawing with crisp white drafting background.
- **Printable PDF (A3 / A4 Landscape):** Page 1 rendered engineering SLD + Page 2 vector **Feeder & Load Schedule** and **EMSD CoP Compliance Summary**.

## Quick Start

```bash
git clone https://github.com/raytong82/hk-stp-sld-converter.git
cd hk-stp-sld-converter
npm ci
cp .env.example .env.local   # optional: for server-side AI Vision keys
npm run dev
```

Open `http://localhost:3000`.

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint checks |
| `npm test` | Run Vitest unit test suite |
| `npm run build` | Build production Next.js bundle |

## Deployment (Vercel + GitHub Actions)

1. Push changes to `main` — Vercel's connected Git integration builds and deploys automatically.
2. GitHub Actions (`.github/workflows/deploy-vercel.yml`) runs `typecheck`, `lint`, `test`, and `build` on every push and PR.
3. To enable CLI-based deployments directly from GitHub Actions, set:
   - Secret: `VERCEL_TOKEN`
   - Variable: `VERCEL_ORG_ID`
   - Variable: `VERCEL_PROJECT_ID`

## Optional Environment Variables

See [`.env.example`](./.env.example). Neither key is required for presets, editing, conversion, offline scan demo, or SVG/PNG/PDF exports.
