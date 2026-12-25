import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Download, Shuffle } from "lucide-react";
import { lazy, Suspense, useRef, useState } from "react";
import {
	BRAND_AGENTS_INDEX_MD,
	BRAND_CSS_TOKENS,
	BRAND_SKILL_MD,
	RAW_COLOR_TOKENS,
	SEMANTIC_VARIABLES,
	SURFACE_THEMES,
	type SurfaceMode,
	XEROX_CAD_SPEC,
	Y2K_SYMBOLS,
	type Y2kSymbol,
} from "@/brand/spec";
import { ChromeAutonomy } from "@/components/ChromeAutonomy";
import { FrameShell } from "@/components/FrameShell";
import { PlateSprite } from "@/components/PlateSprite";
import { type Y2kArchetype, Y2kMark } from "@/components/Y2kMark";

const CadTurntable = lazy(() =>
	import("@/components/CadTurntable").then((m) => ({
		default: m.CadTurntable,
	})),
);

export const Route = createFileRoute("/brand")({
	head: () => ({
		meta: [
			{ title: "Brand System / Tika Capon" },
			{
				name: "description",
				content:
					"Agent-first personal brand system for Tika Capon — raw tokens, semantic variables, Xerox CAD treatment, typography, 5×5 marks, and SKILL.md.",
			},
			{ property: "og:title", content: "Brand System / Tika Capon" },
		],
	}),
	component: BrandPage,
});

type AgentDocTab = "skill" | "agents" | "css";

const ARCHETYPES: Array<{ id: Y2kArchetype; label: string }> = [
	{ id: "procedural", label: "Procedural" },
	{ id: "rotary", label: "Rotary" },
	{ id: "kinetic", label: "Kinetic" },
	{ id: "orbital", label: "Orbital" },
	{ id: "starburst", label: "Starburst" },
	{ id: "wireglobe", label: "Wireglobe" },
	{ id: "triskelion", label: "Triskelion" },
];

function downloadSvg(filename: string, svgString: string) {
	const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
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
	const [agentTab, setAgentTab] = useState<AgentDocTab>("skill");
	const markPreviewRef = useRef<HTMLDivElement | null>(null);
	const emblemPreviewRef = useRef<HTMLDivElement | null>(null);

	const exportEmblemPng = () => {
		const canvas = emblemPreviewRef.current?.querySelector("canvas");
		if (!canvas) return;
		const a = document.createElement("a");
		a.href = canvas.toDataURL("image/png");
		a.download = "tc-chrome-autonomy.png";
		a.click();
	};

	const copyText = async (key: string, text: string) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopiedKey(key);
			window.setTimeout(() => {
				setCopiedKey((curr) => (curr === key ? null : curr));
			}, 1600);
		} catch {
			// Ignore clipboard failures
		}
	};

	const theme = SURFACE_THEMES[surface];

	const exportY2kMarkSvg = () => {
		const svgEl = markPreviewRef.current?.querySelector("svg");
		if (!svgEl) return;
		const clone = svgEl.cloneNode(true) as SVGSVGElement;
		clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
		clone.setAttribute("width", "128");
		clone.setAttribute("height", "128");
		clone.setAttribute("fill", theme.fg);
		clone.removeAttribute("class");
		const safeSeed = (markSeed.trim() || "tc-mark")
			.toLowerCase()
			.replace(/[^a-z0-9-]+/g, "-");
		downloadSvg(`tc-mark-${safeSeed}.svg`, clone.outerHTML);
	};

	const exportHatchSvg = () => {
		const p = hatchPitch;
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${p * 16}" height="${p * 16}" viewBox="0 0 ${p * 16} ${p * 16}">
  <defs>
    <pattern id="tc-hatch" width="${p}" height="${p}" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <line x1="0" y1="0" x2="0" y2="${p}" stroke="${theme.fg}" stroke-width="1" stroke-opacity="0.35" />
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="${theme.bg}" />
  <rect width="100%" height="100%" fill="url(#tc-hatch)" />
</svg>`;
		downloadSvg(`tc-hatch-45deg-${p}px-${surface}.svg`, svg);
	};

	const exportDatumGridSvg = () => {
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
  <rect width="320" height="200" fill="${theme.bg}" />
  <g stroke="${theme.fg}" stroke-opacity="0.22" stroke-width="1">
    <line x1="0" y1="50" x2="320" y2="50" />
    <line x1="0" y1="100" x2="320" y2="100" />
    <line x1="0" y1="150" x2="320" y2="150" />
    <line x1="80" y1="0" x2="80" y2="200" />
    <line x1="160" y1="0" x2="160" y2="200" />
    <line x1="240" y1="0" x2="240" y2="200" />
  </g>
  <g fill="${theme.fg}">
    <rect x="78" y="48" width="4" height="4" />
    <rect x="158" y="98" width="4" height="4" />
    <rect x="238" y="148" width="4" height="4" />
  </g>
  <polyline points="160,100 186,74 268,74" fill="none" stroke="${theme.fg}" stroke-width="1.2" />
  <rect x="157" y="97" width="6" height="6" fill="${theme.fg}" />
</svg>`;
		downloadSvg(`tc-datum-grid-${surface}.svg`, svg);
	};

	const exportSymbolSvg = (sym: Y2kSymbol) => {
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="${sym.viewBox}" style="color:${theme.fg}">
  ${sym.svgBody}
</svg>`;
		downloadSvg(`tc-symbol-${sym.id}-${surface}.svg`, svg);
	};

	const activeAgentDoc =
		agentTab === "skill"
			? {
					key: "doc-skill",
					filename: ".devin/skills/tika-brand/SKILL.md",
					content: BRAND_SKILL_MD,
				}
			: agentTab === "agents"
				? {
						key: "doc-agents",
						filename: "AGENTS.md",
						content: BRAND_AGENTS_INDEX_MD,
					}
				: {
						key: "doc-css",
						filename: "tokens.css",
						content: BRAND_CSS_TOKENS,
					};

	return (
		<FrameShell wide>
			<div className="space-y-14">
				{/* Header */}
				<header className="space-y-5">
					<Link
						to="/"
						className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-7 py-1 text-xs text-white/80 hover:text-white transition-colors"
					>
						<ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
						<span>Index</span>
					</Link>

					<div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
						<div className="space-y-3">
							<p className="text-xs text-white/75 tracking-wider uppercase">
								Agent-First Brand System / REV 02
							</p>
							<h1 className="font-display text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.02] text-white max-w-[72%] sm:max-w-none [text-wrap:balance]">
								Brand Palette
							</h1>
							<p className="text-sm text-white/85 leading-relaxed max-w-[60ch]">
								Code is the source of truth (
								<code className="text-white">src/brand/spec.ts</code>).
								Unopinionated raw tokens, opinionated semantic variables, Xerox
								CAD hardware treatment, and a portable{" "}
								<code className="text-white">SKILL.md</code> so any agent can
								build on-brand UI, labels, or plates without drifting.
							</p>
						</div>

						<div className="flex flex-wrap items-center gap-3 shrink-0">
							<button
								type="button"
								onClick={() => copyText("skill-top", BRAND_SKILL_MD)}
								className="inline-flex items-center gap-2 min-h-10 px-4 text-xs bg-white text-[var(--ground)] font-medium hover:bg-white/90 transition-colors cursor-pointer"
							>
								{copiedKey === "skill-top" ? (
									<>
										<Check className="w-3.5 h-3.5" aria-hidden="true" />
										<span>Copied SKILL.md</span>
									</>
								) : (
									<>
										<Copy className="w-3.5 h-3.5" aria-hidden="true" />
										<span>Copy SKILL.md</span>
									</>
								)}
							</button>

							<button
								type="button"
								onClick={() => copyText("css-top", BRAND_CSS_TOKENS)}
								className="inline-flex items-center gap-2 min-h-10 px-4 text-xs border border-white/40 text-white hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
							>
								{copiedKey === "css-top" ? (
									<>
										<Check className="w-3.5 h-3.5" aria-hidden="true" />
										<span>Copied tokens.css</span>
									</>
								) : (
									<>
										<Copy className="w-3.5 h-3.5" aria-hidden="true" />
										<span>Copy tokens.css</span>
									</>
								)}
							</button>
						</div>
					</div>
				</header>

				<div className="cad-hatch h-3 w-full" aria-hidden="true" />

				{/* 01 / Colors & Semantic Variables */}
				<section aria-labelledby="section-colors" className="space-y-6">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 id="section-colors" className="text-sm text-white">
							01 / Raw Tokens &amp; Semantic Variables
						</h2>
						<span className="text-xs text-white/75">
							Unopinionated tokens → opinionated semantic variables
						</span>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
						{RAW_COLOR_TOKENS.map((swatch) => (
							<div
								key={swatch.token}
								className="border border-white/25 flex flex-col justify-between"
							>
								<button
									type="button"
									onClick={() => copyText(swatch.token, swatch.hex)}
									className="h-32 w-full p-4 flex flex-col justify-between text-left cursor-pointer group border-b border-white/20"
									style={{
										backgroundColor: swatch.hex,
										color: swatch.darkText ? "#000000" : "#FFFFFF",
									}}
									aria-label={`Copy ${swatch.name} hex ${swatch.hex}`}
								>
									<div className="flex items-center justify-between w-full text-xs">
										<span className="font-medium">{swatch.name}</span>
										<span className="opacity-75 group-hover:opacity-100 inline-flex items-center gap-1">
											{copiedKey === swatch.token ? (
												<>
													<Check className="w-3 h-3" aria-hidden="true" />
													<span>Copied</span>
												</>
											) : (
												<span>{swatch.hex}</span>
											)}
										</span>
									</div>
									<span className="text-[11px] opacity-80">{swatch.role}</span>
								</button>

								<dl className="p-3.5 space-y-1.5 text-[11px]">
									<div className="flex justify-between gap-2">
										<dt className="text-white/70">Token</dt>
										<dd className="text-white">{swatch.token}</dd>
									</div>
									<div className="flex justify-between gap-2">
										<dt className="text-white/70">OKLCH</dt>
										<dd className="text-white/90 text-right">{swatch.oklch}</dd>
									</div>
									<div className="flex justify-between gap-2">
										<dt className="text-white/70">Contrast</dt>
										<dd className="text-white/90">{swatch.contrast}</dd>
									</div>
									<div className="pt-1.5 border-t border-white/15 text-white/75 leading-snug">
										{swatch.print}
									</div>
								</dl>
							</div>
						))}
					</div>

					{/* Semantic Variables Table */}
					<div className="border border-white/25 overflow-x-auto">
						<table className="w-full text-left text-xs border-collapse min-w-[640px]">
							<thead>
								<tr className="border-b border-white/25 text-white/75">
									<th className="py-3 px-4 font-normal">Semantic variable</th>
									<th className="py-3 px-4 font-normal">When to use</th>
									<th className="py-3 px-4 font-normal">Klein Blue</th>
									<th className="py-3 px-4 font-normal">Signal Black</th>
									<th className="py-3 px-4 font-normal">1-Bit Thermal</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-white/15">
								{SEMANTIC_VARIABLES.map((v) => (
									<tr key={v.name}>
										<td className="py-2.5 px-4 text-white whitespace-nowrap">
											{v.name}
										</td>
										<td className="py-2.5 px-4 text-white/80">{v.purpose}</td>
										<td className="py-2.5 px-4 whitespace-nowrap">
											<span className="inline-flex items-center gap-2 text-white/90">
												<span
													className="w-3 h-3 border border-white/40 inline-block shrink-0"
													style={{ backgroundColor: v.blue.value }}
													aria-hidden="true"
												/>
												<span>{v.blue.token}</span>
											</span>
										</td>
										<td className="py-2.5 px-4 whitespace-nowrap">
											<span className="inline-flex items-center gap-2 text-white/90">
												<span
													className="w-3 h-3 border border-white/40 inline-block shrink-0"
													style={{ backgroundColor: v.black.value }}
													aria-hidden="true"
												/>
												<span>{v.black.token}</span>
											</span>
										</td>
										<td className="py-2.5 px-4 whitespace-nowrap">
											<span className="inline-flex items-center gap-2 text-white/90">
												<span
													className="w-3 h-3 border border-white/40 inline-block shrink-0"
													style={{ backgroundColor: v.thermal.value }}
													aria-hidden="true"
												/>
												<span>{v.thermal.token}</span>
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</section>

				<div className="cad-hatch h-3 w-full" aria-hidden="true" />

				{/* 02 / Patterns & Motifs */}
				<section aria-labelledby="section-patterns" className="space-y-6">
					<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
						<div>
							<h2 id="section-patterns" className="text-sm text-white">
								02 / Patterns, Motifs &amp; Xerox CAD Treatment
							</h2>
							<p className="text-xs text-white/75 mt-1">
								The structural vocabulary that makes any digital or physical
								artifact unmistakably yours across screens, silkscreen, and
								thermal print.
							</p>
						</div>

						<fieldset
							aria-label="Preview surface"
							className="flex items-center border border-white/30 text-xs self-start sm:self-auto"
						>
							{(["blue", "black", "thermal"] as const).map((mode) => (
								<button
									key={mode}
									type="button"
									aria-pressed={surface === mode}
									onClick={() => setSurface(mode)}
									className={`min-h-9 px-3 cursor-pointer transition-colors ${
										surface === mode
											? "bg-white text-[var(--ground)] font-medium"
											: "text-white/80 hover:text-white"
									}`}
								>
									{SURFACE_THEMES[mode].label}
								</button>
							))}
						</fieldset>
					</div>

					{/* Signature Xerox / Toner-Print CAD Treatment Specimen */}
					<div className="border border-white/25 grid grid-cols-1 lg:grid-cols-12">
						<div
							className="lg:col-span-7 min-h-[280px] sm:min-h-[340px] flex flex-col justify-between p-5 border-b lg:border-b-0 lg:border-r border-white/25 transition-colors duration-150"
							style={{
								backgroundColor: theme.bg,
								color: theme.fg,
							}}
						>
							<div className="flex items-center justify-between text-xs">
								<span>{XEROX_CAD_SPEC.name}</span>
								<span style={{ color: theme.muted }}>
									Live WebGL2 / Hardware Signature
								</span>
							</div>

							<div
								className={`relative w-full aspect-[16/10] max-h-[270px] mx-auto my-2 flex items-center justify-center ${
									surface === "thermal" ? "invert" : ""
								}`}
							>
								<Suspense
									fallback={
										<PlateSprite
											slug="opendose"
											alt="OpenDose xerox CAD preview"
											className="w-full h-full"
										/>
									}
								>
									<CadTurntable
										slug="opendose"
										alt="OpenDose xerox CAD treatment specimen"
										active
										className="w-full h-full"
									/>
								</Suspense>
							</div>

							<div
								className="flex items-center justify-between text-[11px]"
								style={{ color: theme.muted }}
							>
								<span>Hidden-line + 1-bit halftone + 3-density toner halo</span>
								<span>Zero glossy plastic</span>
							</div>
						</div>

						<div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5">
							<div className="space-y-2">
								<p className="text-xs text-white/75 uppercase tracking-wider">
									3-Layer Shader &amp; Print Recipe
								</p>
								<p className="text-xs text-white/85 leading-relaxed">
									{XEROX_CAD_SPEC.summary}
								</p>
							</div>

							<ol className="space-y-4">
								{XEROX_CAD_SPEC.layers.map((layer) => (
									<li
										key={layer.step}
										className="border-t border-white/20 pt-3 space-y-1"
									>
										<div className="flex items-baseline gap-2 text-xs">
											<span className="text-white/60 tabular-nums">
												{layer.step}
											</span>
											<span className="text-white font-medium">
												{layer.label}
											</span>
										</div>
										<p className="text-[11px] text-white/80 leading-relaxed">
											{layer.detail}
										</p>
									</li>
								))}
							</ol>

							<p className="text-[11px] text-white/70 border-t border-white/20 pt-3">
								Source:{" "}
								<code className="text-white">
									src/components/CadTurntable.tsx
								</code>
								. Software artifacts use flat 2D technical schematics instead.
							</p>
						</div>
					</div>

					{/* 2D Structural Patterns */}
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
						{/* Pattern 1: 45° CAD Section Hatch */}
						<div className="border border-white/25 flex flex-col">
							<div
								className="h-48 relative p-4 flex flex-col justify-between transition-colors duration-150"
								style={{
									backgroundColor: theme.bg,
									color: theme.fg,
									backgroundImage: `repeating-linear-gradient(-45deg, ${theme.hatchStroke} 0 1px, transparent 1px ${hatchPitch}px)`,
								}}
							>
								<div className="flex items-center justify-between text-xs">
									<span
										className="px-2 py-0.5"
										style={{ backgroundColor: theme.bg }}
									>
										45° CAD Section Hatch
									</span>
									<span
										className="px-2 py-0.5 tabular-nums"
										style={{ backgroundColor: theme.bg }}
									>
										pitch {hatchPitch}px
									</span>
								</div>
								<span
									className="text-[11px] self-start px-2 py-0.5"
									style={{ backgroundColor: theme.bg, color: theme.muted }}
								>
									Section dividers, tape bands, structural borders
								</span>
							</div>

							<div className="p-4 flex items-center justify-between gap-4 border-t border-white/20 text-xs">
								<label className="flex items-center gap-3 flex-1">
									<span className="text-white/75 shrink-0">Pitch</span>
									<input
										type="range"
										min={6}
										max={20}
										step={2}
										value={hatchPitch}
										onChange={(e) => setHatchPitch(Number(e.target.value))}
										className="w-full accent-white cursor-pointer"
									/>
								</label>
								<button
									type="button"
									onClick={exportHatchSvg}
									className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer shrink-0"
								>
									<Download className="w-3 h-3" aria-hidden="true" />
									<span>SVG</span>
								</button>
							</div>
						</div>

						{/* Pattern 2: Datum Grid + 45° Leader */}
						<div className="border border-white/25 flex flex-col">
							<div
								className="h-48 relative p-4 flex flex-col justify-between transition-colors duration-150 overflow-hidden"
								style={{
									backgroundColor: theme.bg,
									color: theme.fg,
								}}
							>
								<svg
									viewBox="0 0 360 192"
									className="absolute inset-0 w-full h-full"
									aria-hidden="true"
								>
									<g stroke={theme.fg} strokeOpacity="0.18" strokeWidth="1">
										<line x1="0" y1="48" x2="360" y2="48" />
										<line x1="0" y1="96" x2="360" y2="96" />
										<line x1="0" y1="144" x2="360" y2="144" />
										<line x1="90" y1="0" x2="90" y2="192" />
										<line x1="180" y1="0" x2="180" y2="192" />
										<line x1="270" y1="0" x2="270" y2="192" />
									</g>
									<g fill={theme.fg}>
										<rect x="88" y="46" width="4" height="4" />
										<rect x="268" y="142" width="4" height="4" />
										<rect x="88" y="142" width="4" height="4" />
									</g>
									<polyline
										points="180,96 208,68 318,68"
										fill="none"
										stroke={theme.fg}
										strokeWidth="1.25"
									/>
									<rect x="177" y="93" width="6" height="6" fill={theme.fg} />
									<text
										x="214"
										y="62"
										fill={theme.fg}
										fontSize="10"
										fontFamily="Ioskeley Mono, monospace"
									>
										DATUM A / 45° LEADER
									</text>
								</svg>

								<div className="relative flex items-center justify-between text-xs">
									<span>Datum Grid + 45° Callout</span>
									<span style={{ color: theme.muted }}>0px miter</span>
								</div>
								<span
									className="relative text-[11px]"
									style={{ color: theme.muted }}
								>
									Square datum ticks (4px–6px), crisp 45° elbows
								</span>
							</div>

							<div className="p-4 flex items-center justify-between gap-4 border-t border-white/20 text-xs">
								<span className="text-white/75">
									Never concentric circles or soft glows
								</span>
								<button
									type="button"
									onClick={exportDatumGridSvg}
									className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer shrink-0"
								>
									<Download className="w-3 h-3" aria-hidden="true" />
									<span>SVG</span>
								</button>
							</div>
						</div>
					</div>
				</section>

				<div className="cad-hatch h-3 w-full" aria-hidden="true" />

				{/* 03 / Typography */}
				<section aria-labelledby="section-type" className="space-y-6">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 id="section-type" className="text-sm text-white">
							03 / Typography
						</h2>
						<span className="text-xs text-white/75">
							Two fonts only — expressive serif tension vs. deadpan mono
						</span>
					</div>

					<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
						<div className="border border-white/25 p-6 space-y-4">
							<div className="flex items-center justify-between text-xs text-white/75">
								<span>Display / Redaction 35 Bold</span>
								<span>scaleX(1.38)</span>
							</div>
							<p className="font-display text-[36px] sm:text-[44px] leading-[1.02] text-white max-w-[72%]">
								Robotics &amp; Design
							</p>
							<p className="text-xs text-white/80 leading-relaxed">
								Headlines, project titles, and poster/packaging lockups only.
								Never body copy. Note: unlayered{" "}
								<code className="text-white">.font-display</code> sets{" "}
								<code className="text-white">
									transform-origin: left center
								</code>
								.
							</p>
						</div>

						<div className="border border-white/25 p-6 space-y-4">
							<div className="flex items-center justify-between text-xs text-white/75">
								<span>Technical &amp; Body / Ioskeley Mono</span>
								<span>tabular-nums / 60ch</span>
							</div>
							<div className="space-y-2 text-sm text-white">
								<p>OpenDose / Tika Capon</p>
								<p className="text-white/80 tabular-nums">
									TC-001 · REV 02 · 2026.03 · 1200×750
								</p>
							</div>
							<p className="text-xs text-white/80 leading-relaxed">
								All prose, specs, navigation, dates, and part labels. Slash
								separators (<code className="text-white">/</code>), zero em
								dashes, zero rounded sans-serifs.
							</p>
						</div>
					</div>
				</section>

				<div className="cad-hatch h-3 w-full" aria-hidden="true" />

				{/* 04 / Marks */}
				<section aria-labelledby="section-marks" className="space-y-6">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 id="section-marks" className="text-sm text-white">
							04 / Marks &amp; Part Glyphs
						</h2>
						<span className="text-xs text-white/75">
							Live 3D emblem + 4-way bilateral 5×5 part stamps
						</span>
					</div>

					<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
						{/* Live 3D ChromeAutonomy Emblem (silent on /brand) */}
						<div className="border border-white/25 p-6 flex flex-col justify-between gap-6">
							<div className="flex items-center justify-between text-xs text-white/75">
								<span>Primary Emblem / ChromeAutonomy</span>
								<span>Live 3D WebGL (silent)</span>
							</div>
							<div
								ref={emblemPreviewRef}
								className="h-36 flex items-center justify-center transition-colors duration-150"
								style={{ backgroundColor: theme.bg }}
							>
								<ChromeAutonomy width={140} height={96} muted />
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
								<span>4-way bilateral SVG</span>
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
												onClick={() => setMarkArchetype(arch.id)}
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
									Pure geometry — zero chiral pinwheels, letters, or digits
								</span>
								<button
									type="button"
									onClick={exportY2kMarkSvg}
									className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
								>
									<Download className="w-3 h-3" aria-hidden="true" />
									<span>SVG</span>
								</button>
							</div>
						</div>
					</div>

					{/* Separate Y2K Technical Symbols Registry */}
					<div className="space-y-4 pt-2">
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<h3 className="text-xs text-white uppercase tracking-wider">
								Y2K Technical Symbols (1-Bit Vector Stamps)
							</h3>
							<span className="text-xs text-white/75">
								Orbital, gyroscopic &amp; registration geometry — separate from
								5×5 part glyphs
							</span>
						</div>

						<div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
							{Y2K_SYMBOLS.map((sym) => (
								<div
									key={sym.id}
									className="border border-white/25 flex flex-col justify-between"
								>
									<div
										className="h-32 p-4 flex items-center justify-center transition-colors duration-150 border-b border-white/20"
										style={{
											backgroundColor: theme.bg,
											color: theme.fg,
										}}
									>
										<svg
											viewBox={sym.viewBox}
											className="w-16 h-16"
											aria-hidden="true"
											// biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static SVG paths from src/brand/spec.ts
											dangerouslySetInnerHTML={{ __html: sym.svgBody }}
										/>
									</div>

									<div className="p-3 flex flex-col gap-2">
										<div className="flex items-baseline justify-between gap-2 text-xs">
											<span className="text-white font-medium truncate">
												{sym.name}
											</span>
											<span className="text-[10px] text-white/65 tabular-nums shrink-0">
												{sym.code}
											</span>
										</div>
										<p className="text-[11px] text-white/75 leading-snug">
											{sym.usage}
										</p>
										<button
											type="button"
											onClick={() => exportSymbolSvg(sym)}
											className="mt-1 inline-flex items-center justify-center gap-1.5 min-h-8 px-2.5 text-[11px] border border-white/30 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer self-start"
										>
											<Download className="w-3 h-3" aria-hidden="true" />
											<span>SVG</span>
										</button>
									</div>
								</div>
							))}
						</div>
					</div>
				</section>

				<div className="cad-hatch h-3 w-full" aria-hidden="true" />

				{/* 05 / Agent-First Spec */}
				<section aria-labelledby="section-agent" className="space-y-6">
					<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
						<div>
							<h2 id="section-agent" className="text-sm text-white">
								05 / Agent-First Documentation
							</h2>
							<p className="text-xs text-white/75 mt-1">
								Generated from{" "}
								<code className="text-white">src/brand/spec.ts</code> — copy the
								skill, repo index, or token file directly into any agent
								workflow.
							</p>
						</div>

						<fieldset
							aria-label="Agent specification file"
							className="flex items-center border border-white/30 text-xs self-start sm:self-auto"
						>
							{(
								[
									{ id: "skill", label: "SKILL.md" },
									{ id: "agents", label: "AGENTS.md" },
									{ id: "css", label: "tokens.css" },
								] as const
							).map((tab) => (
								<button
									key={tab.id}
									type="button"
									aria-pressed={agentTab === tab.id}
									onClick={() => setAgentTab(tab.id)}
									className={`min-h-9 px-3 cursor-pointer transition-colors ${
										agentTab === tab.id
											? "bg-white text-[var(--ground)] font-medium"
											: "text-white/80 hover:text-white"
									}`}
								>
									{tab.label}
								</button>
							))}
						</fieldset>
					</div>

					<div className="border border-white/25">
						<div className="flex items-center justify-between px-4 py-2.5 border-b border-white/20 text-xs">
							<span className="text-white/80">{activeAgentDoc.filename}</span>
							<button
								type="button"
								onClick={() =>
									copyText(activeAgentDoc.key, activeAgentDoc.content)
								}
								className="inline-flex items-center gap-1.5 min-h-8 px-2.5 border border-white/35 hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
							>
								{copiedKey === activeAgentDoc.key ? (
									<>
										<Check className="w-3 h-3" aria-hidden="true" />
										<span>Copied</span>
									</>
								) : (
									<>
										<Copy className="w-3 h-3" aria-hidden="true" />
										<span>Copy</span>
									</>
								)}
							</button>
						</div>
						<pre className="p-4 sm:p-5 text-[11px] sm:text-xs text-white/90 leading-relaxed overflow-x-auto max-h-[420px]">
							<code>{activeAgentDoc.content}</code>
						</pre>
					</div>
				</section>
			</div>
		</FrameShell>
	);
}
