# AGENTS.md — AI Agent Handbook

This document provides repository context, domain rules, architecture invariants, and workflow conventions for AI coding agents working on **HK STP Circuit-to-SLD Converter**.

## Project Overview

A Next.js 15 web application that converts Hong Kong Sewage Treatment Plant (HK STP) multi-line electrical circuit diagrams into standardized **IEC 60617 Single Line Diagrams (SLDs)** aligned with Hong Kong **Drainage Services Department (DSD)** General Specification, **EMSD Code of Practice (CoP)** for the Electricity (Wiring) Regulations (Cap. 406E), and **BS 7671** wiring conventions.

- **Repository:** `https://github.com/raytong82/hk-stp-sld-converter`
- **Primary Supply Standards:** CLP Power / HK Electric, 11 kV / 380 V (nominal 3-phase LV), 50 Hz, TN-S earthing
- **Input Mode (Hybrid):**
  1. Offline deterministic presets (4 realistic HK STP MCC / Substation circuits)
  2. Interactive form editor & raw JSON netlist editor (zero API key required)
  3. Optional AI Vision upload (`POST /api/analyze`) for PNG/JPEG/WebP/PDF schematics via user-supplied (BYOK) or server env key (`GEMINI_API_KEY` or `OPENAI_API_KEY`)
- **Outputs:** Live interactive SLD canvas, standalone SVG, High-DPI PNG, and A3/A4 landscape engineering PDF (Drawing + Load Schedule + EMSD Compliance Summary).

## Architecture Map

```text
.
├── .github/workflows/
│   └── deploy-vercel.yml        # CI checks + conditional Vercel CLI deployment
├── AGENTS.md                    # AI agent context & engineering invariants
├── CONTRIBUTING.md              # Collaborator workflow & setup guide
├── PROGRESS.md                  # Milestone tracking & ADR log
├── README.md                    # Project overview & quick start
├── src/
│   ├── app/
│   │   ├── api/analyze/route.ts # POST /api/analyze (Gemini 2.5 Flash / OpenAI GPT-4o Vision)
│   │   ├── globals.css          # Tailwind v4 styles & CAD grid backdrop
│   │   ├── layout.tsx           # Root HTML metadata & styling
│   │   └── page.tsx             # Entry page rendering StudioWorkspace
│   ├── components/
│   │   ├── CircuitEditorPanel.tsx    # Visual Circuit / Edit Circuit / Netlist JSON tabs
│   │   ├── DiagnosticsDrawer.tsx     # Conversion Trace / Load Schedule / EMSD Checks
│   │   ├── ImportModal.tsx           # AI Vision upload + Offline Scan Demo + JSON I/O
│   │   ├── MultiLineCircuitViewer.tsx# BS 7671 3-phase power + control ladder SVG viewer
│   │   ├── SldCanvasViewer.tsx       # Interactive zoom/pan IEC 60617 SLD canvas
│   │   ├── StudioWorkspace.tsx       # Top-level client state & toast orchestrator
│   │   └── TopToolbar.tsx            # Presets, view modes, Import, Export dropdown
│   ├── lib/
│   │   ├── engine/
│   │   │   ├── converter.ts          # Multi-line to SLD reduction engine + audit log
│   │   │   ├── electrical-calc.ts    # Deterministic FLC, demand, and EMSD CoP checks
│   │   │   ├── sld-layout.ts         # Deterministic 2D layout coordinate engine
│   │   │   └── sld-svg-builder.ts    # Standalone inline-attribute SVG serializer
│   │   ├── export/
│   │   │   └── exporters.ts          # Client-side SVG, PNG, and dynamic jsPDF A3/A4 export
│   │   ├── presets/
│   │   │   └── hk-stp-presets.ts     # 4 HK STP presets + offline AI scan demo schematic
│   │   └── schema/
│   │       └── circuit.ts            # Canonical Zod schemas & TypeScript types
│   └── __tests__/
│       ├── converter.test.ts
│       ├── electrical-calc.test.ts
│       ├── schema.test.ts
│       └── sld-layout.test.ts
└── vercel.json                  # Next.js Vercel config (no region pinning)
```

## Non-Negotiable Engineering Invariants

1. **Schema Validation Gate:** Every netlist JSON edit, file import, and AI Vision response **must** be validated through `CircuitSchematicSchema` in `src/lib/schema/circuit.ts` before entering React state or the converter engine.
2. **Standalone Exportable SVG:** `src/lib/engine/sld-svg-builder.ts` must emit pure SVG XML with explicit inline attributes (`fill`, `stroke`, `stroke-width`, `font-family`, `font-size`). **Never** rely on Tailwind classes, external stylesheets, or CSS custom properties inside exported SVG strings, so SVG/PNG/PDF exports render identically everywhere.
3. **Client-Only `jsPDF` Import:** Never import `jspdf` at the top level of SSR-rendered modules. Always use dynamic `await import("jspdf")` inside client export handlers in `src/lib/export/exporters.ts`.
4. **Deterministic Electrical Calculations:** Keep all FLC, diversity/standby demand, utilization, and EMSD CoP checks pure and deterministic inside `src/lib/engine/electrical-calc.ts`, with matching Vitest coverage in `src/__tests__/`.
5. **HK BS 7671 Harmonized Colors (Multi-Line Viewer):** L1 Brown `#92400e`, L2 Black `#1e293b`, L3 Grey `#64748b`, Neutral Blue `#2563eb`, PE Green/Yellow `#16a34a`.
6. **Security & Secrets:** Never log, echo, store, or return user-supplied BYOK API keys in `/api/analyze`. Never commit `.env` or `.env.local`. Never place `${{ secrets.VERCEL_TOKEN }}` inside a GitHub Actions job-level `if:` expression.
7. **Progress Tracking:** Update `PROGRESS.md` whenever completing a milestone, adding a preset/symbol, changing architecture, or updating deployment metadata.

## Standard Verification Commands

Run all four checks before committing or opening a PR:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Adding New HK STP Presets or IEC 60617 Symbols

- **Presets:** Add a typed `CircuitSchematic` object to `HK_STP_PRESETS` in `src/lib/presets/hk-stp-presets.ts`. Ensure it passes `CircuitSchematicSchema` and triggers zero `error` findings in `runEmsdComplianceChecks`.
- **Symbols:** Update the enum in `src/lib/schema/circuit.ts`, mapping logic in `src/lib/engine/converter.ts`, coordinate geometry in `src/lib/engine/sld-layout.ts`, rendering in **both** `src/lib/engine/sld-svg-builder.ts` and `src/components/SldCanvasViewer.tsx` (keep visual parity 1:1), and legend entries in both files.
