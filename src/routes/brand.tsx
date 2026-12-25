import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Download, Shuffle } from "lucide-react";
import { useRef, useState } from "react";
import { ChromeAutonomy } from "@/components/ChromeAutonomy";
import { FrameShell } from "@/components/FrameShell";
import { type Y2kArchetype, Y2kMark } from "@/components/Y2kMark";
import { playTick } from "@/lib/audio";

export const Route = createFileRoute("/brand")({
	head: () => ({
		meta: [
			{ title: "Brand / Tika Capon" },
			{
				name: "description",
				content:
					"Personal brand system: colors, typography, CAD patterns, marks, and 1-bit print rules.",
			},
			{ property: "og:title", content: "Brand / Tika Capon" },
		],
	}),
	component: BrandPage,
});

type SurfaceMode = "blue" | "black" | "thermal";

interface Swatch {
	name: string;
	role: string;
	hex: string;
	oklch: string;
	print: string;
	contrast: string;
	darkText?: boolean;
}

const SWATCHES: Swatch[] = [
	{
		name: "Klein Blue",
		role: "Primary ground",
		hex: "#002FFF",
		oklch: "oklch(0.457 0.296 264.1)",
		print: "Pantone 2728 C / RAL 5002 / CMYK 100 82 0 0",
		contrast: "7.6:1 with White",
	},
	{
		name: "Signal Black",
		role: "Black mode & 1-bit ink",
		hex: "#000000",
		oklch: "oklch(0 0 0)",
		print: "RAL 9005 / CMYK 0 0 0 100",
		contrast: "21:1 with White",
	},
	{
		name: "Pure White",
		role: "Primary ink & label stock",
		hex: "#FFFFFF",
		oklch: "oklch(1 0 0)",
		print: "RAL 9003 / Uncoated white / Thermal stock",
		contrast: "7.6:1 on Klein Blue",
		darkText: true,
	},
	{
		name: "Raw Aluminum",
		role: "Hardware & bead-blasted metal",
		hex: "#D4D6DC",
		oklch: "oklch(0.872 0.008 264)",
		print: "6061-T6 clear anodized / RAL 7035",
		contrast: "14.4:1 with Black",
		darkText: true,
	},
];

const ARCHETYPES: Array<{ id: Y2kArchetype; label: string }> = [
	{ id: "procedural", label: "Procedural" },
	{ id: "rotary", label: "Rotary" },
	{ id: "kinetic", label: "Kinetic" },
	{ id: "orbital", label: "Orbital" },
	{ id: "starburst", label: "Starburst" },
	{ id: "wireglobe", label: "Wireglobe" },
	{ id: "triskelion", label: "Triskelion" },
];

const BRAND_CSS_TOKENS = `:root {
  --tc-blue: #002FFF;
  --tc-black: #000000;
  --tc-white: #FFFFFF;
  --tc-aluminum: #D4D6DC;
  --tc-radius: 0px;
  --tc-font-display: "Redaction 35", Georgia, serif;
  --tc-font-mono: "Ioskeley Mono", ui-monospace, monospace;
}`;

const BRAND_AGENT_PROMPT = `Design in Tika Capon's neo-industrial robotics & design system:
- Colors (strictly 3 + 1 physical neutral): International Klein Blue (#002FFF), Pure White (#FFFFFF), Signal Black (#000000), Raw Aluminum (#D4D6DC). Must also survive 1-bit black ink on white thermal stock.
- Typography: Display headings in Redaction 35 Bold (horizontally stretched ~1.38x, tight -0.03em tracking). All body, specs, and metadata in Ioskeley Mono with tabular-nums. Never add a third font.
- Geometry: Strictly 0px border-radius everywhere. Crisp 1px hairline rules. Inverted solid-block active/hover bars.
- Signature patterns: 45° CAD section hatch (1px line, 10px pitch), 1-bit xerox halftone with fine edge toner splatter, square 4–6px drafting datum ticks with 45° mitered leader lines, and 5x5 geometric Y2kMark glyphs.
- Copy & metadata grammar: Slash separators ("Title / Tika Capon"), zero em dashes, zero fluff, zero decorative gradients or drop shadows.`;

const SURFACE_STYLES: Record<
	SurfaceMode,
	{ bg: string; fg: string; muted: string; border: string; label: string }
> = {
	blue: {
		bg: "#002FFF",
		fg: "#FFFFFF",
		muted: "rgba(255,255,255,0.5)",
		border: "rgba(255,255,255,0.28)",
		label: "Klein Blue",
	},
	black: {
		bg: "#000000",
		fg: "#FFFFFF",
		muted: "rgba(255,255,255,0.5)",
		border: "rgba(255,255,255,0.28)",
		label: "Signal Black",
	},
	thermal: {
		bg: "#FFFFFF",
		fg: "#000000",
		muted: "rgba(0,0,0,0.45)",
		border: "rgba(0,0,0,0.22)",
		label: "1-Bit Thermal",
	},
};

function buildHatchSvg(fg: string, pitch = 10): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${pitch * 4}" height="${pitch * 4}" viewBox="0 0 ${pitch * 4} ${pitch * 4}">
  <defs>
    <pattern id="tc-hatch" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="${pitch}" stroke="${fg}" stroke-width="1" />
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#tc-hatch)" />
</svg>`;
}

function buildDatumGridSvg(fg: string): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
  <defs>
    <pattern id="tc-datum" width="40" height="40" patternUnits="userSpaceOnUse">
      <rect x="18" y="18" width="4" height="4" fill="${fg}" />
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#tc-datum)" />
</svg>`;
}

function downloadSvg(filename: string, svgText: string) {
	const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}

function BrandPage() {
	const [copiedKey, setCopiedKey] = useState<string | null>(null);
	const [surface, setSurface] = useState<SurfaceMode>("blue");
	const [markSeed, setMarkSeed] = useState("TC-001");
	const [markArchetype, setMarkArchetype] =
		useState<Y2kArchetype>("procedural");
	const [hatchPitch, setHatchPitch] = useState(10);
	const markPreviewRef = useRef<HTMLDivElement | null>(null);
	const emblemPreviewRef = useRef<HTMLDivElement | null>(null);

	const exportEmblemPng = () => {
		const canvas = emblemPreviewRef.current?.querySelector("canvas");
		if (!canvas) return;
		const a = document.createElement("a");
		a.href = canvas.toDataURL("image/png");
		a.download = "tc-chrome-autonomy.png";
		a.click();
		playTick();
	};

	const copyText = async (key: string, text: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopiedKey(key);
			playTick();
			window.setTimeout(() => {
				setCopiedKey((prev) => (prev === key ? null : prev));
			}, 1400);
		} catch {
			// Ignore clipboard failures
		}
	};

	const exportCurrentMark = () => {
		const svg = markPreviewRef.current?.querySelector("svg");
		if (!svg) return;
		const clone = svg.cloneNode(true) as SVGSVGElement;
		clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
		clone.setAttribute("width", "128");
		clone.setAttribute("height", "128");
		clone.removeAttribute("class");
		clone.style.color = SURFACE_STYLES[surface].fg;
		const slug =
			markSeed
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/^-|-$/g, "") || "mark";
		downloadSvg(`tc-mark-${slug}.svg`, clone.outerHTML);
		playTick();
	};

	const theme = SURFACE_STYLES[surface];

	return (
		<FrameShell wide>
			<article className="pb-16 flex flex-col gap-16">
				{/* Header */}
				<header className="flex flex-col gap-6">
					<Link
						to="/"
						className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-7 text-xs text-white/80 hover:text-white transition-colors duration-150 w-fit"
					>
						<ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
						<span>Back</span>
					</Link>

					<div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
						<div className="flex flex-col gap-3 min-w-0">
							<h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] leading-[1.02] max-w-[72%] sm:max-w-none">
								Brand System
							</h1>
							<p className="text-sm leading-[1.7] text-white/85 max-w-[60ch] [text-wrap:pretty]">
								Four constraints repeated everywhere — web, thermal shipping
								labels, PCB silkscreens, hardware enclosures, and print.
							</p>
						</div>

						<div className="flex flex-wrap items-center gap-2.5">
							<button
								type="button"
								onClick={() => copyText("prompt", BRAND_AGENT_PROMPT)}
								className="inline-flex items-center gap-2 min-h-10 px-4 bg-white text-[var(--ground)] text-xs font-medium cursor-pointer hover:bg-white/90 transition-colors duration-150"
							>
								{copiedKey === "prompt" ? (
									<Check className="w-3.5 h-3.5" aria-hidden="true" />
								) : (
									<Copy className="w-3.5 h-3.5" aria-hidden="true" />
								)}
								<span>
									{copiedKey === "prompt"
										? "Prompt copied"
										: "Copy brand prompt"}
								</span>
							</button>
							<button
								type="button"
								onClick={() => copyText("css", BRAND_CSS_TOKENS)}
								className="inline-flex items-center gap-2 min-h-10 px-4 border border-white/40 text-white text-xs cursor-pointer hover:bg-white hover:text-[var(--ground)] hover:border-white transition-colors duration-150"
							>
								{copiedKey === "css" ? (
									<Check className="w-3.5 h-3.5" aria-hidden="true" />
								) : (
									<Copy className="w-3.5 h-3.5" aria-hidden="true" />
								)}
								<span>
									{copiedKey === "css" ? "CSS copied" : "Copy CSS tokens"}
								</span>
							</button>
						</div>
					</div>

					<div className="cad-hatch" aria-hidden="true" />
				</header>

				{/* 01 / Colors */}
				<section className="flex flex-col gap-6">
					<div className="flex items-baseline justify-between gap-4">
						<h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
							01 / Colors
						</h2>
						<span className="text-xs text-white/75 tabular-nums">
							3 core + 1 metal neutral
						</span>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
						{SWATCHES.map((swatch) => {
							const isCopied = copiedKey === swatch.hex;
							return (
								<button
									key={swatch.hex}
									type="button"
									onClick={() => copyText(swatch.hex, swatch.hex)}
									className="text-left border border-white/25 flex flex-col cursor-pointer group hover:border-white transition-colors duration-150"
								>
									<div
										className="h-28 w-full flex items-end justify-between p-3.5 border-b border-white/20"
										style={{
											backgroundColor: swatch.hex,
											color: swatch.darkText ? "#000000" : "#FFFFFF",
										}}
									>
										<span className="text-xs font-medium tabular-nums">
											{swatch.hex}
										</span>
										<span className="text-[11px] opacity-80">
											{isCopied ? "Copied" : "Copy"}
										</span>
									</div>
									<div className="p-3.5 flex flex-col gap-1.5 text-xs">
										<div className="flex items-baseline justify-between gap-2">
											<span className="font-medium text-white">
												{swatch.name}
											</span>
											<span className="text-[11px] text-white/75">
												{swatch.role}
											</span>
										</div>
										<p className="text-[11px] text-white/75 tabular-nums">
											{swatch.oklch}
										</p>
										<p className="text-[11px] text-white/75">{swatch.print}</p>
										<p className="text-[11px] text-white/75 tabular-nums">
											{swatch.contrast}
										</p>
									</div>
								</button>
							);
						})}
					</div>
				</section>

				{/* 02 / Patterns & Surface Canvas */}
				<section className="flex flex-col gap-6">
					<div className="flex flex-wrap items-center justify-between gap-4">
						<div className="flex flex-col gap-1">
							<h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
								02 / Patterns &amp; Motifs
							</h2>
							<p className="text-xs text-white/80">
								Test every motif across digital grounds and 1-bit thermal print.
							</p>
						</div>

						<fieldset
							aria-label="Preview surface"
							className="flex items-center border border-white/30 text-xs"
						>
							{(["blue", "black", "thermal"] as const).map((mode) => (
								<button
									key={mode}
									type="button"
									onClick={() => {
										setSurface(mode);
										playTick();
									}}
									className={`min-h-9 px-3 cursor-pointer transition-colors duration-150 ${
										surface === mode
											? "bg-white text-[var(--ground)] font-medium"
											: "text-white/85 hover:text-white"
									}`}
								>
									{SURFACE_STYLES[mode].label}
								</button>
							))}
						</fieldset>
					</div>

					<div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
						{/* Pattern 1: 45° CAD Section Hatch */}
						<div className="border border-white/25 flex flex-col">
							<div
								className="h-52 w-full p-5 flex flex-col justify-between transition-colors duration-150"
								style={{ backgroundColor: theme.bg, color: theme.fg }}
							>
								<div
									className="w-full flex-1"
									style={{
										backgroundImage: `repeating-linear-gradient(-45deg, ${theme.fg} 0 1px, transparent 1px ${hatchPitch}px)`,
									}}
								/>
								<div className="pt-3 flex items-center justify-between text-[11px] tabular-nums">
									<span>45° CAD SECTION HATCH</span>
									<span>1px / {hatchPitch}px</span>
								</div>
							</div>
							<div className="p-3.5 border-t border-white/20 flex items-center justify-between gap-3 text-xs">
								<label className="flex items-center gap-2 text-white/80">
									<span>Pitch</span>
									<input
										type="range"
										min={6}
										max={20}
										step={2}
										value={hatchPitch}
										onChange={(e) => setHatchPitch(Number(e.target.value))}
										className="w-20 accent-white"
									/>
								</label>
								<button
									type="button"
									onClick={() => {
										downloadSvg(
											`tc-hatch-${hatchPitch}px.svg`,
											buildHatchSvg(theme.fg, hatchPitch),
										);
										playTick();
									}}
									className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
								>
									<Download className="w-3 h-3" aria-hidden="true" />
									<span>SVG</span>
								</button>
							</div>
						</div>

						{/* Pattern 2: Datum Grid + 45° Leader Callout */}
						<div className="border border-white/25 flex flex-col">
							<div
								className="h-52 w-full p-5 relative overflow-hidden flex flex-col justify-between transition-colors duration-150"
								style={{ backgroundColor: theme.bg, color: theme.fg }}
							>
								<svg
									viewBox="0 0 320 140"
									className="w-full flex-1 relative z-10"
									aria-label="Square datum grid and 45 degree leader callout specimen"
								>
									{[24, 64, 104, 144, 184, 224, 264, 296].map((x) =>
										[20, 60, 100].map((y) => (
											<rect
												key={`${x}-${y}`}
												x={x - 1.5}
												y={y - 1.5}
												width={3}
												height={3}
												fill={theme.muted}
											/>
										)),
									)}
									<rect
										x="44"
										y="48"
										width="92"
										height="64"
										fill="none"
										stroke={theme.fg}
										strokeWidth="1.4"
									/>
									<rect x="87" y="45" width="6" height="6" fill={theme.fg} />
									<polyline
										points="90,48 128,16 154,16"
										fill="none"
										stroke={theme.fg}
										strokeWidth="1.4"
									/>
									<rect x="154" y="4" width="114" height="24" fill={theme.fg} />
									<text
										x="211"
										y="20"
										textAnchor="middle"
										fill={theme.bg}
										fontSize="11"
										fontFamily="Ioskeley Mono, ui-monospace, monospace"
									>
										DATUM / 01
									</text>
								</svg>
								<div className="pt-2 flex items-center justify-between text-[11px] tabular-nums relative z-10">
									<span>DATUM TICKS + 45° LEADER</span>
									<span>0px RADIUS</span>
								</div>
							</div>
							<div className="p-3.5 border-t border-white/20 flex items-center justify-between gap-3 text-xs">
								<span className="text-white/80">4–6px square ticks</span>
								<button
									type="button"
									onClick={() => {
										downloadSvg(
											"tc-datum-grid.svg",
											buildDatumGridSvg(theme.fg),
										);
										playTick();
									}}
									className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
								>
									<Download className="w-3 h-3" aria-hidden="true" />
									<span>SVG</span>
								</button>
							</div>
						</div>

						{/* Pattern 3: 1-Bit Xerox Halftone */}
						<div className="border border-white/25 flex flex-col">
							<div
								className="h-52 w-full p-5 flex flex-col justify-between transition-colors duration-150"
								style={{ backgroundColor: theme.bg, color: theme.fg }}
							>
								<div className="flex-1 grid grid-cols-3 gap-2">
									{[
										{ density: "4px", size: "1px", label: "20%" },
										{ density: "4px", size: "1.5px", label: "50%" },
										{ density: "3px", size: "1.6px", label: "80%" },
									].map((step) => (
										<div
											key={step.label}
											className="flex flex-col justify-end p-2 border"
											style={{
												borderColor: theme.border,
												backgroundImage: `radial-gradient(${theme.fg} ${step.size}, transparent ${step.size})`,
												backgroundSize: `${step.density} ${step.density}`,
											}}
										>
											<span
												className="text-[10px] px-1 w-fit tabular-nums"
												style={{ backgroundColor: theme.bg, color: theme.fg }}
											>
												{step.label}
											</span>
										</div>
									))}
								</div>
								<div className="pt-3 flex items-center justify-between text-[11px] tabular-nums">
									<span>1-BIT XEROX HALFTONE</span>
									<span>PURE BINARY INK</span>
								</div>
							</div>
							<div className="p-3.5 border-t border-white/20 flex items-center justify-between gap-3 text-xs">
								<span className="text-white/80">
									No grey midtones — pure ink or ground
								</span>
							</div>
						</div>
					</div>
				</section>

				{/* 03 / Typography & Grammar */}
				<section className="flex flex-col gap-6">
					<div className="flex items-baseline justify-between gap-4">
						<h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
							03 / Typography
						</h2>
						<span className="text-xs text-white/75">
							2 fonts, zero exceptions
						</span>
					</div>

					<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
						<div className="border border-white/25 p-6 flex flex-col gap-4 min-w-0">
							<div className="flex items-baseline justify-between text-xs text-white/75">
								<span>Display / Redaction 35 Bold</span>
								<span className="tabular-nums">scaleX(1.38) · -0.03em</span>
							</div>
							<p className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[0.96] max-w-[72%]">
								Robotics &amp; Design
							</p>
							<p className="text-xs text-white/80 leading-[1.65] max-w-[52ch]">
								Used exclusively for primary wordmarks, project titles, and
								section headers. Never body copy, never UI labels.
							</p>
						</div>

						<div className="border border-white/25 p-6 flex flex-col gap-4 min-w-0">
							<div className="flex items-baseline justify-between text-xs text-white/75">
								<span>Technical / Ioskeley Mono</span>
								<span className="tabular-nums">
									60ch measure · tabular-nums
								</span>
							</div>
							<div className="flex flex-col gap-2 text-sm text-white">
								<p className="font-medium">
									OpenDose / Tika Capon &nbsp;·&nbsp; 2026.03 &nbsp;·&nbsp; REV
									01
								</p>
								<p className="text-xs leading-[1.7] text-white/80">
									0123456789 — ABCDEFGHIJKLMNOPQRSTUVWXYZ —
									abcdefghijklmnopqrstuvwxyz
								</p>
							</div>
							<p className="text-xs text-white/80 leading-[1.65] max-w-[52ch]">
								Slash separators (`/`), zero em dashes in titles, `0px` corners,
								inverted solid-block active states.
							</p>
						</div>
					</div>
				</section>

				{/* 04 / Marks */}
				<section className="flex flex-col gap-6">
					<div className="flex items-baseline justify-between gap-4">
						<h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
							04 / Marks
						</h2>
						<span className="text-xs text-white/75">
							Deterministic 5×5 part glyphs + R&amp;D emblem
						</span>
					</div>

					<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
						{/* Live 3D ChromeAutonomy Emblem */}
						<div className="border border-white/25 p-6 flex flex-col justify-between gap-6">
							<div className="flex items-center justify-between text-xs text-white/75">
								<span>Primary Emblem / ChromeAutonomy</span>
								<span>Live 3D WebGL</span>
							</div>
							<div
								ref={emblemPreviewRef}
								className="h-36 flex items-center justify-center transition-colors duration-150"
								style={{ backgroundColor: theme.bg }}
							>
								<ChromeAutonomy width={140} height={96} excited />
							</div>
							<div className="flex items-center justify-between text-xs">
								<span className="text-white/80">
									Orbital chrome R&amp;D emblem used across capon.io
								</span>
								<button
									type="button"
									onClick={exportEmblemPng}
									className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
								>
									<Download className="w-3 h-3" aria-hidden="true" />
									<span>PNG</span>
								</button>
							</div>
						</div>

						{/* Live Y2kMark Generator */}
						<div className="border border-white/25 p-6 flex flex-col justify-between gap-5">
							<div className="flex items-center justify-between text-xs text-white/75">
								<span>Part Glyph / Y2kMark (5×5)</span>
								<span>Infinite seeded SVG</span>
							</div>

							<div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-5">
								<div
									ref={markPreviewRef}
									className="w-28 h-28 shrink-0 flex items-center justify-center transition-colors duration-150 border"
									style={{
										backgroundColor: theme.bg,
										color: theme.fg,
										borderColor: theme.border,
									}}
								>
									<Y2kMark
										seed={markSeed || "TC-001"}
										archetype={markArchetype}
										className="w-16 h-16"
									/>
								</div>

								<div className="flex-1 flex flex-col gap-3 min-w-0">
									<div className="flex items-end gap-2">
										<label className="flex-1 flex flex-col gap-1 text-xs min-w-0">
											<span className="text-white/75">Part / project seed</span>
											<input
												type="text"
												value={markSeed}
												onChange={(e) => {
													setMarkSeed(e.target.value);
													if (markArchetype !== "procedural") {
														setMarkArchetype("procedural");
													}
												}}
												placeholder="TC-001"
												className="bg-transparent border-b border-white/40 focus:border-white py-1.5 text-sm text-white outline-none"
											/>
										</label>
										<button
											type="button"
											aria-label="Randomize seed"
											onClick={() => {
												const n = Math.floor(100 + Math.random() * 900);
												setMarkSeed(`TC-${n}`);
												setMarkArchetype("procedural");
												playTick();
											}}
											className="inline-flex items-center justify-center min-h-9 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
										>
											<Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
										</button>
									</div>

									<div className="flex flex-wrap gap-1.5">
										{ARCHETYPES.map((arch) => (
											<button
												key={arch.id}
												type="button"
												onClick={() => {
													setMarkArchetype(arch.id);
													playTick();
												}}
												className={`min-h-8 px-2 text-[11px] border cursor-pointer transition-colors ${
													markArchetype === arch.id
														? "bg-white text-[var(--ground)] border-white font-medium"
														: "border-white/30 text-white/80 hover:border-white"
												}`}
											>
												{arch.label}
											</button>
										))}
									</div>
								</div>
							</div>

							<div className="flex items-center justify-between text-xs">
								<span className="text-white/80">
									Same seed always produces the exact same glyph
								</span>
								<button
									type="button"
									onClick={exportCurrentMark}
									className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
								>
									<Download className="w-3 h-3" aria-hidden="true" />
									<span>SVG</span>
								</button>
							</div>
						</div>
					</div>
				</section>
			</article>
		</FrameShell>
	);
}
