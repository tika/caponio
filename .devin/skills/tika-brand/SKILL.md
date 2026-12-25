---
name: tika-brand
description: Tika Capon personal brand & neo-industrial design system. Invoke before designing or building any UI, page, label, hardware plate, slide deck, or artifact for Tika Capon / capon.io.
---

# Tika Capon / Personal Brand System

Code is the source of truth (`src/brand/spec.ts`). Every artifact must remain unmistakably recognizable across digital screens, 203 dpi thermal shipping labels, PCB silkscreens, and physical hardware.

## 1. Raw Tokens vs. Semantic Variables
Keep tokens unopinionated and variables opinionated. Components consume semantic variables, never raw hex codes.

### Raw Tokens
- `--raw-klein`: `#002FFF` (`oklch(0.47 0.30 264)` / Pantone 2728 C / RAL 5002 / CMYK 100 82 0 0)
- `--raw-black`: `#000000` (`oklch(0 0 0)` / Pantone Black 6 C / RAL 9005 / CMYK 0 0 0 100)
- `--raw-white`: `#FFFFFF` (`oklch(1 0 0)` / Uncoated stock / White silkscreen)
- `--raw-aluminum`: `#D4D6DC` (Physical anodized 6061-T6 hardware only — never a web background)

### Semantic Variables
| Variable | Klein Blue (default) | Signal Black (`data-theme="black"`) | 1-Bit Thermal (`data-theme="thermal"`) |
| --- | --- | --- | --- |
| `--surface-ground` | `--raw-klein` | `--raw-black` | `--raw-white` |
| `--ink-primary` | `--raw-white` | `--raw-white` | `--raw-black` |
| `--ink-muted` | `rgba(255,255,255,0.78)` | `rgba(255,255,255,0.75)` | `rgba(0,0,0,0.72)` |
| `--border-hairline` | `rgba(255,255,255,0.28)` | `rgba(255,255,255,0.25)` | `rgba(0,0,0,0.28)` |
| `--invert-bg` | `--raw-white` | `--raw-white` | `--raw-black` |
| `--invert-fg` | `--raw-klein` | `--raw-black` | `--raw-white` |

## 2. Typography
- **Display**: `Redaction 35 Bold`, `transform: scaleX(1.38)`, tight leading (`1.0–1.05`). Because `.font-display` sets `transform-origin: left center` unlayered, pass `style={{ transformOrigin: "center" }}` whenever centering display text.
- **Technical / UI / Body**: `Ioskeley Mono`, `tabular-nums`, prose locked to `max-w-[60ch]`.
- **Copy grammar**: slash separators (`OpenDose / Tika Capon`), tabular dates (`2026.03`, `REV 01`), zero em dashes, zero fluff, never use CSS `uppercase` transforms (`text-transform: uppercase`).

## 3. Structural Motifs & Patterns
- **0px sharp geometry**: zero border-radius, zero drop shadows, zero gradients, zero blur glassmorphism.
- **45° CAD section hatch**: repeating `1px` diagonal rules at `8–12px` pitch (`.cad-hatch`) for section bands and dividers.
- **Square datum ticks + 45° leader callouts**: sharp `4px–6px` square nodes + `1px` mitered 45° leader lines (`InteractivePlate`). Never use concentric circles or soft glows.
- **5×5 Perforated `Y2kMark`**: circular perforations on a rigid 5×5 grid for part-ID / project stamps (`14px–24px`). Procedural generation MUST use strictly 4-way bilateral symmetry (`D2`) and reject alphanumeric silhouettes (`H, I, 1, O, 0, X, 8`). Never use chiral 90° rotational symmetry (`C4`).
- **Primary Emblem**: live 3D `<ChromeAutonomy />` WebGL2 gimbal. Always pass `muted` on utility/reference pages where sound is unwanted.

## 4. Xerox / Toner-Print CAD Treatment (Hardware Signature)
Hardware is never rendered as glossy plastic 3D. Use the 3-layer Xerox CAD treatment (`src/components/CadTurntable.tsx`):
1. **Hidden-line silhouette & creases**: crisp `1px` contour + hard-edge crease lines (`> 32°` dihedral) with depth culling.
2. **1-bit interior halftone**: high-contrast stipple shading clamped to `≤ 2px` dot pitch so geometry survives 203 dpi thermal/riso print.
3. **3-density edge toner scatter**: fine `1px` micro-dust hugging the silhouette, `~1.8px` mid-range toner grains, and rare `~2.5px` stray flecks.

Software is never rendered as fake 3D boxes — use flat 2D technical schematics (`PlateSprite`).

## 5. Rules & Exceptions
- **Used-twice-first**: Never add decorative symbols, icons, or tokens to `/brand` or `src/brand/spec.ts` until used in ≥ 2 real routes or physical artifacts. Always showcase live production components (`ChromeAutonomy`, `CadTurntable`) rather than legacy static fallbacks (`rd-mark.svg`).
- **Silent utility pages**: Utility/reference routes like `/brand` must emit zero sound (no `playTick`, always pass `muted` to `ChromeAutonomy`).
- `className` passed to shared primitives is for **layout only** (margins, grid placement), never for overriding surface colors or corner radius.
- **Exceptions**:
  - `bg-white` / `bg-black` / `text-white` Tailwind utilities are allowed for inverted active controls.
  - Raw hex values are allowed inside `src/brand/spec.ts`, `src/styles.css`, and `scripts/generate-og.py`.
  - Arbitrary widths (`max-w-[60ch]`) are allowed for reading measure constraints.
- **Verification**: Run `corepack pnpm exec biome check`, `corepack pnpm exec tsc --noEmit`, `corepack pnpm build`, and visually inspect rendered screenshots at `1440×900` and `390×844`.
