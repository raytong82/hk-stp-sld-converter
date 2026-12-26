# Contributing Guide

Thank you for contributing to the **HK STP Circuit-to-SLD Converter**!

## Local Setup

### Prerequisites
- Node.js **22+** (LTS)
- npm **10+**
- Optional: Gemini API key or OpenAI API key for testing AI Vision schematic upload (`/api/analyze`)

### Installation

```bash
git clone https://github.com/raytong82/hk-stp-sld-converter.git
cd hk-stp-sld-converter
npm ci
cp .env.example .env.local   # optional: populate GEMINI_API_KEY or OPENAI_API_KEY
npm run dev
```

Open `http://localhost:3000`. All 4 HK STP presets, the interactive editor, JSON import/export, and SVG/PNG/PDF exports work completely offline with no API key required.

## Branching & Pull Request Workflow

1. Create a descriptive branch from `main`:
   - `feat/<short-name>` for new features, presets, or IEC symbols
   - `fix/<short-name>` for bug fixes or layout/calc corrections
   - `docs/<short-name>` for documentation updates
2. Make focused, minimal commits following Conventional Commits (e.g., `feat: add sludge biogas CHP preset`).
3. Update `PROGRESS.md` with completed items or architectural decisions if applicable.
4. Run the full verification suite locally before pushing:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
5. Open a Pull Request targeting `main` and confirm the GitHub Actions `ci` job passes.

### PR Quality Checklist
- [ ] `CircuitSchematicSchema` validation preserved for any new input paths
- [ ] `buildStandaloneSldSvg` remains standalone (inline attributes only, no Tailwind/CSS vars)
- [ ] `SldCanvasViewer` and `sld-svg-builder` remain visually synchronized
- [ ] Unit tests added/updated in `src/__tests__/` for calculation, conversion, or layout changes
- [ ] `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass
- [ ] `PROGRESS.md` updated if a milestone or architecture choice changed
- [ ] No secrets or `.env.local` files staged

## Adding a New HK STP Preset

1. Open `src/lib/presets/hk-stp-presets.ts`.
2. Add a new `CircuitSchematic` entry using realistic Hong Kong DSD plant parameters (11 kV / 380 V, 50 Hz, TN-S, typical fault level 25–50 kA).
3. Include realistic `dutyRole` (`Duty`, `Assist`, `Standby`, `Essential`, `Spare`), starter types (`VSD`, `SOFT_STARTER`, `STAR_DELTA`, `DOL`), breaker ratings sized for ≥1.15× FLC, and CLP/HKE harmonic mitigation tags on VSD feeders ≥75 kW.
4. Run `npm test` — `schema.test.ts`, `converter.test.ts`, `electrical-calc.test.ts`, and `sld-layout.test.ts` automatically validate every preset in `HK_STP_PRESETS`.

## Adding IEC 60617 Symbols

1. Extend `loadType` or `starterType` in `src/lib/schema/circuit.ts`.
2. Add conversion labels in `src/lib/engine/converter.ts`.
3. Update layout spacing if required in `src/lib/engine/sld-layout.ts`.
4. Render the symbol identically in `src/lib/engine/sld-svg-builder.ts` and `src/components/SldCanvasViewer.tsx`.
5. Add tests in `src/__tests__/sld-layout.test.ts`.

## Vercel & GitHub Actions Deployment Setup

The repository includes `.github/workflows/deploy-vercel.yml`.

- **Vercel Native Git Integration** deploys automatically on pushes to `main` and opens preview URLs for PRs.
- **GitHub Actions CLI Deployment** runs automatically whenever the following repository Secrets/Variables are configured in **GitHub → Settings → Secrets and variables → Actions**:
  - Secret: `VERCEL_TOKEN` — Create at https://vercel.com/account/tokens
  - Variable (or Secret): `VERCEL_ORG_ID` — Team ID (`team_...`)
  - Variable (or Secret): `VERCEL_PROJECT_ID` — Project ID (`prj_...`)

When `VERCEL_TOKEN` is not configured, the `deploy-vercel` job logs a helpful notice and exits `0` so CI remains green while Vercel's native Git integration handles deployments.
