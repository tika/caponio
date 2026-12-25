export type SurfaceMode = "blue" | "black" | "thermal";

export interface RawColorToken {
	token: string;
	name: string;
	role: string;
	hex: string;
	oklch: string;
	print: string;
	contrast: string;
	darkText?: boolean;
}

export interface SemanticVariable {
	name: string;
	purpose: string;
	blue: { token: string; value: string };
	black: { token: string; value: string };
	thermal: { token: string; value: string };
}

export const RAW_COLOR_TOKENS: RawColorToken[] = [
	{
		token: "--raw-klein",
		name: "Klein Blue",
		role: "Signature primary ground",
		hex: "#002FFF",
		oklch: "oklch(0.47 0.30 264)",
		print: "Pantone 2728 C / RAL 5002 / CMYK 100 82 0 0",
		contrast: "7.6:1 w/ White",
	},
	{
		token: "--raw-black",
		name: "Signal Black",
		role: "Dark ground & thermal ink",
		hex: "#000000",
		oklch: "oklch(0 0 0)",
		print: "Pantone Black 6 C / RAL 9005 / CMYK 0 0 0 100",
		contrast: "21:1 w/ White",
	},
	{
		token: "--raw-white",
		name: "Pure White",
		role: "Primary ink & thermal paper",
		hex: "#FFFFFF",
		oklch: "oklch(1 0 0)",
		print: "Uncoated stock / White silkscreen / CMYK 0 0 0 0",
		contrast: "7.6:1 on Blue",
		darkText: true,
	},
	{
		token: "--raw-aluminum",
		name: "Raw Aluminum",
		role: "Physical / anodized neutral",
		hex: "#D4D6DC",
		oklch: "oklch(0.87 0.01 264)",
		print: "Bead-blasted 6061-T6 / Pantone Cool Gray 2 C",
		contrast: "Hardware only",
		darkText: true,
	},
];

export const SEMANTIC_VARIABLES: SemanticVariable[] = [
	{
		name: "--surface-ground",
		purpose: "Page & artifact canvas ground",
		blue: { token: "raw-klein", value: "#002FFF" },
		black: { token: "raw-black", value: "#000000" },
		thermal: { token: "raw-white", value: "#FFFFFF" },
	},
	{
		name: "--ink-primary",
		purpose: "Display headings, primary copy, active marks",
		blue: { token: "raw-white", value: "#FFFFFF" },
		black: { token: "raw-white", value: "#FFFFFF" },
		thermal: { token: "raw-black", value: "#000000" },
	},
	{
		name: "--ink-muted",
		purpose: "Metadata, indices, captions (≥ 4.5:1 WCAG AA)",
		blue: { token: "raw-white / 78%", value: "rgba(255,255,255,0.78)" },
		black: { token: "raw-white / 75%", value: "rgba(255,255,255,0.75)" },
		thermal: { token: "raw-black / 72%", value: "rgba(0,0,0,0.72)" },
	},
	{
		name: "--border-hairline",
		purpose: "1px sharp structural dividers & frames",
		blue: { token: "raw-white / 28%", value: "rgba(255,255,255,0.28)" },
		black: { token: "raw-white / 25%", value: "rgba(255,255,255,0.25)" },
		thermal: { token: "raw-black / 28%", value: "rgba(0,0,0,0.28)" },
	},
	{
		name: "--invert-bg",
		purpose: "Active pills, primary CTA fill, keycap states",
		blue: { token: "raw-white", value: "#FFFFFF" },
		black: { token: "raw-white", value: "#FFFFFF" },
		thermal: { token: "raw-black", value: "#000000" },
	},
	{
		name: "--invert-fg",
		purpose: "Text inside inverted active surfaces",
		blue: { token: "raw-klein", value: "#002FFF" },
		black: { token: "raw-black", value: "#000000" },
		thermal: { token: "raw-white", value: "#FFFFFF" },
	},
];

export const XEROX_CAD_SPEC = {
	name: "Xerox / Toner-Print CAD Treatment",
	summary:
		"Every hardware artifact is rendered as a high-contrast 1-bit technical print — crisp hidden-line geometry, fine interior halftone shading, and a 3-density toner dust halo.",
	layers: [
		{
			step: "01",
			label: "Hidden-line silhouette & creases",
			detail:
				"1px sharp contour & hard-edge crease lines (>32° dihedral) with back-face depth culling. No smooth plastic speculars, no soft drop shadows.",
		},
		{
			step: "02",
			label: "1-bit interior halftone",
			detail:
				"Ordered/stochastic stipple shading clamped to ≤ 2px dot pitch on lit faces so forms read clearly at 1× and survive 203 dpi thermal or riso print.",
		},
		{
			step: "03",
			label: "3-density edge toner scatter",
			detail:
				"Layered particle halo bleeding off the silhouette: fine 1px micro-dust hugging the edge, ~1.8px mid-range toner grains, and rare ~2.5px stray ink flecks.",
		},
	],
} as const;

export const SURFACE_THEMES: Record<
	SurfaceMode,
	{
		label: string;
		bg: string;
		fg: string;
		muted: string;
		border: string;
		hatchStroke: string;
	}
> = {
	blue: {
		label: "Klein Blue",
		bg: "#002FFF",
		fg: "#FFFFFF",
		muted: "rgba(255,255,255,0.78)",
		border: "rgba(255,255,255,0.28)",
		hatchStroke: "rgba(255,255,255,0.28)",
	},
	black: {
		label: "Signal Black",
		bg: "#000000",
		fg: "#FFFFFF",
		muted: "rgba(255,255,255,0.75)",
		border: "rgba(255,255,255,0.25)",
		hatchStroke: "rgba(255,255,255,0.25)",
	},
	thermal: {
		label: "1-Bit Thermal",
		bg: "#FFFFFF",
		fg: "#000000",
		muted: "rgba(0,0,0,0.72)",
		border: "rgba(0,0,0,0.28)",
		hatchStroke: "rgba(0,0,0,0.32)",
	},
};

export const BRAND_CSS_TOKENS = `/* Unopinionated raw tokens */
:root {
  --raw-klein: #002FFF;
  --raw-black: #000000;
  --raw-white: #FFFFFF;
  --raw-aluminum: #D4D6DC;
  --radius-none: 0px;
  --font-display: "Redaction 35", Georgia, serif;
  --font-mono: "Ioskeley Mono", ui-monospace, monospace;
}

/* Opinionated semantic variables (default: Klein Blue) */
:root {
  --surface-ground: var(--raw-klein);
  --ink-primary: var(--raw-white);
  --ink-muted: rgba(255, 255, 255, 0.78);
  --border-hairline: rgba(255, 255, 255, 0.28);
  --invert-bg: var(--raw-white);
  --invert-fg: var(--raw-klein);
}

[data-theme="black"] {
  --surface-ground: var(--raw-black);
  --ink-muted: rgba(255, 255, 255, 0.75);
  --border-hairline: rgba(255, 255, 255, 0.25);
  --invert-fg: var(--raw-black);
}

[data-theme="thermal"] {
  --surface-ground: var(--raw-white);
  --ink-primary: var(--raw-black);
  --ink-muted: rgba(0, 0, 0, 0.72);
  --border-hairline: rgba(0, 0, 0, 0.28);
  --invert-bg: var(--raw-black);
  --invert-fg: var(--raw-white);
}`;

export const BRAND_SKILL_MD = `---
name: tika-brand
description: Tika Capon personal brand & neo-industrial design system. Use before designing or building any UI, page, label, hardware plate, slide deck, or artifact for Tika Capon / capon.io.
---

# Tika Capon / Personal Brand System

Code is the source of truth (\`src/brand/spec.ts\`). Every output must remain unmistakably recognizable across digital screens, 203 dpi thermal labels, PCB silkscreens, and physical hardware.

## 1. Raw Tokens vs. Semantic Variables
Use semantic variables in components; never hardcode raw hex values outside token definitions.

- Raw tokens: \`--raw-klein: #002FFF\`, \`--raw-black: #000000\`, \`--raw-white: #FFFFFF\`, \`--raw-aluminum: #D4D6DC\` (physical hardware only).
- Semantic variables: \`--surface-ground\`, \`--ink-primary\`, \`--ink-muted\` (≥ 4.5:1 WCAG AA), \`--border-hairline\`, \`--invert-bg\`, \`--invert-fg\`, \`--radius-none: 0px\`.
- Supported modes: **Klein Blue** (default), **Signal Black** (\`data-theme="black"\`), **1-Bit Thermal** (\`data-theme="thermal"\`, black ink on white/kraft stock).

## 2. Typography
- Display: **Redaction 35 Bold**, \`transform: scaleX(1.38)\`, tight leading (\`1.0–1.05\`). Note: \`.font-display\` uses \`transform-origin: left center\` — override inline with \`transformOrigin: "center"\` when centering.
- Technical / UI / Body: **Ioskeley Mono**, \`tabular-nums\`, prose constrained to \`max-w-[60ch]\`.
- Copy grammar: slash separators (\`OpenDose / Tika Capon\`), zero em dashes, zero marketing fluff.

## 3. Structural Motifs & Patterns
- **0px corner radius** everywhere. No drop shadows, no gradients, no blur glassmorphism.
- **45° CAD section hatch**: repeating 1px diagonal strokes at 8–12px pitch for dividers and bands.
- **Square datum ticks (4px–6px) + 45° leader lines**: mitered 1px callout pointers, never bullseyes or soft glows.
- **5×5 Perforated \`Y2kMark\`**: strictly 4-way bilateral symmetry (\`D2\`) on a 5×5 circular-dot matrix. Never use chiral 90° rotational symmetry (prevents swastikas) and reject alphanumeric silhouettes (\`H, I, 1, O, 0, X, 8\`).
- **Primary Emblem**: live 3D \`<ChromeAutonomy />\` orbital gimbal (pass \`muted\` on utility/brand pages).

## 4. Xerox / Toner-Print CAD Treatment (Hardware Signature)
Hardware models are never rendered as glossy plastic 3D renders. Apply the 3-layer Xerox CAD treatment (\`src/components/CadTurntable.tsx\`):
1. **Hidden-line silhouette & crease edges**: sharp 1px contour and hard-edge (>32°) lines with depth culling.
2. **1-bit interior halftone**: crisp stipple shading clamped to ≤ 2px dot pitch.
3. **3-density edge toner scatter**: 1px micro-dust hugging the silhouette, ~1.8px mid-range toner grains, and rare ~2.5px stray flecks.
Software projects use flat 2D technical schematics (\`PlateSprite\`), never fake 3D boxes.

## 5. Rules & Exceptions
- **No arbitrary border radii, third fonts, or fourth screen colors.**
- **\`className\` on shared primitives is for layout only** (margin/grid placement), never for restyling the primitive's surface or radius.
- **Exceptions**: \`bg-white\` / \`bg-black\` utility classes are allowed for inverted active states; raw hex values are allowed in \`src/brand/spec.ts\`, \`src/styles.css\`, and \`scripts/generate-og.py\`.
- **Verification loop**: After any visual change, run \`pnpm exec biome check\`, \`pnpm exec tsc --noEmit\`, \`pnpm build\`, and visually inspect rendered screenshots at \`1440×900\` and \`390×844\`.`;

export const BRAND_AGENTS_INDEX_MD = `# AGENTS.md — capon.io

Read \`.devin/skills/tika-brand/SKILL.md\` before building or modifying any UI, route, or brand artifact.

## Source of Truth
- \`src/brand/spec.ts\` — raw color tokens, semantic variables, Xerox CAD spec, and copyable skill/token exports.
- \`src/styles.css\` — global CSS variables (\`--ground\`), Redaction 35 / Ioskeley Mono fonts, \`.cad-hatch\`, focus rings.

## Component Structure (one-way: routes -> molecules -> primitives)
- **Primitives**: \`Y2kMark\`, \`ChromeAutonomy\`, \`PlateSprite\`, \`CadTurntable\`, \`InteractivePlate\`
- **Layouts / Molecules**: \`FrameShell\`, \`InstrumentLayout\`, \`ProjectSnake\`
- **Data**: \`src/data/projects.ts\` (project metadata, \`callouts\` in \`1200×750\` plate space)

## Non-Negotiable Rules
1. Only 3 screen colors (\`#002FFF\`, \`#000000\`, \`#FFFFFF\`); \`0px\` radius; no gradients or shadows.
2. Only 2 fonts: \`Redaction 35 Bold\` (\`scaleX(1.38)\`) and \`Ioskeley Mono\` (\`max-w-[60ch]\`).
3. No em dashes anywhere in UI or copy — use \`/\` separators.
4. Hardware uses the 3-layer Xerox CAD treatment; software uses flat 2D technical schematics.
5. Verify every visual change with \`biome check\`, \`tsc --noEmit\`, \`vite build\`, and screenshots at \`1440×900\` + \`390×844\`.`;
