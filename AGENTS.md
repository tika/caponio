# AGENTS.md — capon.io

Before building or modifying any UI, route, plate, or brand artifact, read the `tika-brand` skill (`SKILL.md`).

## Source of Truth
- `src/brand/spec.ts` — raw color tokens, semantic variables, Xerox CAD treatment spec, and agent skill/token exports.
- `src/styles.css` — CSS variables (`--ground`), `Redaction 35` + `Ioskeley Mono` font faces, `.cad-hatch`, `:focus-visible`, and `forced-colors`.
- `src/data/projects.ts` — project metadata, notes, and `1200×750` `InteractivePlate` callout definitions.
- Hardware cover plates use the preloaded `public/projects/plates-sprite.webp`. Regenerate with `pnpm plates:sprite`; `src/data/projects.test.ts` enforces coverage, layout, preload, rendering, and size.

## Structure (dependencies flow one way: routes -> layouts -> primitives)
- **Primitives**:
  - `src/components/Y2kMark.tsx` — 5×5 perforated CNC dot-matrix mark (named presets + safe 4-way bilateral procedural generator).
  - `src/components/ChromeAutonomy.tsx` — live 3D WebGL2 orbital gimbal emblem (supports `muted` prop).
  - `src/components/CadTurntable.tsx` — live WebGL2 hidden-line + 1-bit halftone + 3-density toner dust CAD renderer (hardware only).
  - `src/components/PlateSprite.tsx` — instant sprite-sheet plate renderer (software schematics & pre-hydration hardware).
  - `src/components/InteractivePlate.tsx` — data-driven `1200×750` SVG datum-tick & 45° leader callout overlay with click-to-scroll.
- **Layouts / Molecules**:
  - `src/components/FrameShell.tsx` — interior page shell (`Tika Capon` single-line header, mobile `About`-only nav + social footer).
  - `src/components/layouts/InstrumentLayout.tsx` — `/` and `/projects` stage, ARIA tablist, filter bar, mobile scroll-focus rotation.
  - `src/components/ProjectSnake.tsx` — Konami code (`↑↑↓↓←→←→BA`) modal Easter egg.

## Non-Negotiable Rules
1. **3 screen colors only**: Klein Blue `#002FFF`, Signal Black `#000000`, Pure White `#FFFFFF` (plus `#D4D6DC` for physical hardware only).
2. **Sharp geometry**: `0px` corner radius everywhere; no gradients, no drop shadows, no glassmorphism.
3. **2 fonts only**: `Redaction 35 Bold` (`scaleX(1.38)`) and `Ioskeley Mono` (`tabular-nums`, `max-w-[60ch]` for prose).
4. **Copy grammar**: slash separators (`Project / Tika Capon`), zero em dashes.
5. **Hardware vs. Software**: hardware uses the 3-layer Xerox CAD treatment; software uses flat 2D technical schematics.
6. **Accessibility**: `≥ 4.5:1` contrast, `≥ 44px` mobile tap targets, semantic landmarks, `prefers-reduced-motion` guards.
7. **Verification**: run `corepack pnpm exec biome check`, `corepack pnpm exec tsc --noEmit`, `corepack pnpm build`, and visually inspect rendered screenshots at `1440×900` and `390×844` for visual changes. State clearly what was verified vs. unverified.
