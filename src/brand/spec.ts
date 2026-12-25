import brandSkillMd from "../../.devin/skills/tika-brand/SKILL.md?raw";
import agentsIndexMd from "../../AGENTS.md?raw";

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

export const BRAND_SKILL_MD = brandSkillMd.trim();

export const BRAND_AGENTS_INDEX_MD = agentsIndexMd.trim();
