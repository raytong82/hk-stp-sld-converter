# PROGRESS.md — Development Progress & Decision Log

| Field | Value |
| :--- | :--- |
| **Project** | HK STP Circuit-to-SLD Converter |
| **Repository** | https://github.com/raytong82/hk-stp-sld-converter |
| **Live Deployment (Vercel)** | _Ready — add `VERCEL_TOKEN` secret or connect GitHub App to deploy_ |
| **Vercel Team / Org ID** | `team_hKPV9aEpAmj6TKXDz9sng5ji` |
| **Vercel Project ID** | `prj_uwRtX0UCnPtCg3FGtj7nWSADSviH` (`hk-stp-sld-converter`) |
| **GitHub Actions CI Run** | [Run 51921062403 (Success)](https://github.com/raytong82/hk-stp-sld-converter/actions/runs/51921062403) |
| **Stack** | Next.js 15, React 19, TypeScript, Tailwind CSS v4, Zod, jsPDF, Vitest |
| **Standards** | HK DSD General Spec, EMSD CoP (Cap. 406E), BS 7671, IEC 60617 (11 kV / 380 V, 50 Hz, TN-S) |

## Milestone Checklist

- [x] **Phase 1: Project Setup & GitHub Repo**
  - [x] Created project `HK STP Circuit-to-SLD Converter`
  - [x] Created public repository `raytong82/hk-stp-sld-converter`
  - [x] Initialized local git checkout at `/home/antigravity/raytong82/hk-stp-sld-converter`
- [x] **Phase 2: Next.js Scaffold & Documentation**
  - [x] Created `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `vercel.json`, `.gitignore`, `.env.example`
  - [x] Created `AGENTS.md`, `CONTRIBUTING.md`, `PROGRESS.md`, `README.md`
  - [x] Installed dependencies (`npm install`, 393 packages + `package-lock.json`)
- [x] **Phase 3: Core Schema, HK STP Presets & Conversion Engine**
  - [x] Zod schema (`src/lib/schema/circuit.ts`)
  - [x] 4 HK STP presets + offline AI scan demo (`src/lib/presets/hk-stp-presets.ts`)
  - [x] Electrical calculations & EMSD CoP compliance checks (`src/lib/engine/electrical-calc.ts`)
  - [x] Deterministic converter + audit log (`src/lib/engine/converter.ts`)
  - [x] 2D IEC 60617 layout engine (`src/lib/engine/sld-layout.ts`)
  - [x] Standalone inline-attribute SVG builder (`src/lib/engine/sld-svg-builder.ts`)
- [x] **Phase 4: Exporters & AI Vision API**
  - [x] Client-side SVG, PNG, and A3/A4 landscape PDF exporters (`src/lib/export/exporters.ts`)
  - [x] `POST /api/analyze` route supporting Gemini 2.5 Flash (images/PDF) and OpenAI GPT-4o (images)
- [x] **Phase 5: Engineering Studio UI**
  - [x] `TopToolbar`, `MultiLineCircuitViewer`, `CircuitEditorPanel`, `SldCanvasViewer`, `DiagnosticsDrawer`, `ImportModal`, `StudioWorkspace`, `src/app/icon.svg`
  - [x] Fixed flex overflow (`min-w-0` / `shrink-0`) and responsive left-pane SVG scaling after browser smoke check
- [x] **Phase 6: CI/CD Workflow**
  - [x] `.github/workflows/deploy-vercel.yml` (CI checks + conditional Vercel CLI deploy)
- [x] **Phase 7: Verification**
  - [x] Vitest unit tests (`schema`, `electrical-calc`, `converter`, `sld-layout`) — 4/4 files, 12/12 passed
  - [x] `npm run typecheck` (0 errors), `npm run lint` (0 errors/warnings), `npm run build` (Next.js 15.5.31 clean)
  - [x] Browser UI smoke test at `1280×712`: zero console/page errors, centered SLD with zero overflow on Sha Tin STW and Stonecutters Island STW, live Edit Circuit sync, Offline Scan Demo, Diagnostics tabs, and SVG export verified
- [x] **Phase 8: Push & Vercel Project Setup**
  - [x] Pushed to `origin main` (commit `1569fa6`)
  - [x] Verified GitHub Actions workflow `CI & Deploy to Vercel` passed (`run 51921062403`)
  - [x] Created Vercel project `hk-stp-sld-converter` (`prj_uwRtX0UCnPtCg3FGtj7nWSADSviH`)
  - [x] Configured GitHub Actions variables (`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`)
  - [ ] Activate live deployment (user action: add `VERCEL_TOKEN` secret in GitHub repo settings and run `workflow_dispatch` / push to `main`, or grant Vercel GitHub App access to `raytong82/hk-stp-sld-converter`)

## Architecture Decision Records (ADRs)

### ADR-001: Hybrid Circuit Input Workflow
- **Context:** Users need reliable offline conversion for HK STP electrical training/engineering plus the option to upload scanned/PDF schematics.
- **Decision:** Provide 4 curated HK STP presets, an interactive form/JSON editor, and an offline sample scan demo alongside an optional `POST /api/analyze` AI Vision endpoint supporting BYOK or env API keys.
- **Trade-off:** Slightly larger surface area than a single-mode tool, but guarantees zero-config usability with no mandatory API key.

### ADR-002: Deterministic IEC 60617 Layout + Inline SVG Serialization
- **Context:** Auto-layout graph libraries often produce overlapping lines unsuitable for formal DSD/IEC single line diagrams, and Tailwind CSS classes break when serializing SVGs to PNG/PDF.
- **Decision:** Implement a deterministic engineering grid layout engine (`sld-layout.ts`) paired with a pure standalone inline-attribute SVG string serializer (`sld-svg-builder.ts`) and matching React SVG renderer (`SldCanvasViewer.tsx`).
- **Trade-off:** Requires keeping the string builder and React component visually aligned, but guarantees crisp, collision-free CAD-style drawings across screen, SVG, PNG, and PDF exports.

### ADR-003: Dynamic Client-Side `jsPDF` A3/A4 Landscape Export
- **Context:** Formal HK STP submissions require printable A3/A4 landscape engineering drawings with title blocks and accompanying feeder/load schedules.
- **Decision:** Dynamically import `jspdf` inside client-side export handlers, rasterizing the standalone SVG at high DPI for Page 1 and drawing a crisp vector Feeder/Load Schedule + EMSD compliance summary on Page 2.
- **Trade-off:** Keeps SSR bundles lightweight and avoids server Chromium dependencies on Vercel Hobby plans.

### ADR-004: Dual Vercel Git Integration + Graceful GitHub Actions Workflow
- **Context:** The user requested a GitHub Actions workflow to deploy to Vercel while also connecting the repository to Vercel directly.
- **Decision:** Run full CI (`typecheck`, `lint`, `test`, `build`) on every push/PR, and run Vercel CLI deployment when `VERCEL_TOKEN` is configured — exiting gracefully with setup instructions when the secret is absent (never putting secrets in job-level `if:` expressions).
- **Trade-off:** Ensures CI stays green immediately upon repo creation while enabling full Actions-driven CLI deploys once the user adds `VERCEL_TOKEN`.

## Future Roadmap

- [ ] CAD DXF export (AutoCAD R12/2018 layer-separated SLD output)
- [ ] CSV / Excel export for Equipment, Cable, and Protection Relay Schedules
- [ ] Short-circuit prospective fault current (`Isc`) and voltage drop (`ΔV%`) calculator per cable run
- [ ] Biogas CHP co-generation & Solar PV rooftop grid-tie HK STP presets
- [ ] Multi-sheet drawing linking (11 kV HV ring to downstream LV MCC boards)
- [ ] LocalStorage / URL hash diagram persistence and sharing
