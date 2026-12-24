import { useState } from "react";

interface CadPart {
	id: string;
	code: string;
	label: string;
	spec: string;
	/** Exact SVG path silhouette in 1200×750 coordinate space */
	d: string;
	/** Anchor point on the part where the CAD datum dot sits */
	anchor: [number, number];
	/** Elbow point for the 45° CAD leader line */
	elbow: [number, number];
	/** Which side the callout shelf extends toward */
	align: "left" | "right";
}

const CAD_ASSEMBLIES: Record<string, CadPart[]> = {
	opendose: [
		{
			id: "flange",
			code: "03",
			label: "CAPTIVE FLANGE",
			spec: "4× countersunk M3 · tool-free lid",
			d: "M 402,332 A 196,112 0 1 0 794,332 A 196,112 0 1 0 402,332 Z",
			anchor: [432, 332],
			elbow: [256, 332],
			align: "left",
		},
		{
			id: "housing",
			code: "04",
			label: "KNURLED CHASSIS",
			spec: "Vertical grip flutes · Ø76mm OD",
			d: "M 402,342 A 196,112 0 0 0 794,342 L 794,458 A 196,112 0 0 1 402,458 Z",
			anchor: [502, 502],
			elbow: [298, 560],
			align: "left",
		},
		{
			id: "track",
			code: "02",
			label: "DOSING CHANNEL",
			spec: "240° chamfered well · radial index",
			d: "M 464,332 A 136,78 0 1 0 736,332 A 136,78 0 1 0 464,332 Z",
			anchor: [478, 302],
			elbow: [300, 182],
			align: "left",
		},
		{
			id: "rotor",
			code: "01",
			label: "CENTRAL ROTOR",
			spec: "Ø38mm · 3-roller eccentric hub",
			d: "M 548,295 C 548,274 590,264 620,264 C 668,264 686,282 686,304 C 686,326 668,342 652,344 L 652,374 C 652,390 600,394 600,374 L 600,350 C 570,352 544,344 544,332 L 544,348 C 544,362 490,362 490,342 L 490,310 C 490,290 526,288 548,295 Z",
			anchor: [614, 298],
			elbow: [768, 172],
			align: "right",
		},
		{
			id: "barbs",
			code: "05",
			label: "PORT MANIFOLD",
			spec: "Dual compression ports · 4mm ID",
			d: "M 758,334 L 898,412 L 888,430 L 748,352 Z",
			anchor: [824, 382],
			elbow: [942, 304],
			align: "right",
		},
	],
	"jumping-robot": [
		{
			id: "actuator",
			code: "01",
			label: "ACTUATOR HEAD",
			spec: "Brushless hub · cable-winch capstan",
			d: "M 524,186 A 76,44 0 1 1 676,186 L 676,244 A 76,44 0 0 1 524,244 Z",
			anchor: [638, 184],
			elbow: [786, 144],
			align: "right",
		},
		{
			id: "spring",
			code: "02",
			label: "HELICAL SPRING",
			spec: "Linear energy store · k = 1.8 N/mm",
			d: "M 564,268 C 564,254 636,254 636,268 L 636,512 C 636,526 564,526 564,512 Z",
			anchor: [626, 392],
			elbow: [806, 344],
			align: "right",
		},
		{
			id: "linkage",
			code: "03",
			label: "4-BAR LINKAGE",
			spec: "Shoulder-bolt pivots · vertical path",
			d: "M 548,220 L 456,296 C 434,310 436,338 460,342 L 560,536 L 578,526 L 478,326 L 562,238 Z",
			anchor: [462, 316],
			elbow: [288, 250],
			align: "left",
		},
		{
			id: "knee",
			code: "04",
			label: "TRAILING KNEE",
			spec: "Recessed hex pocket · field-swappable",
			d: "M 642,272 L 758,464 C 774,484 756,512 732,504 L 642,566 L 630,548 L 724,482 L 626,284 Z",
			anchor: [738, 480],
			elbow: [876, 466],
			align: "right",
		},
		{
			id: "foot",
			code: "05",
			label: "COMPLIANT FOOT",
			spec: "Elastomer pad · impact damping",
			d: "M 504,588 A 96,54 0 1 0 696,588 A 96,54 0 1 0 504,588 Z",
			anchor: [552, 594],
			elbow: [338, 606],
			align: "left",
		},
	],
	"ear-cuff": [
		{
			id: "crest",
			code: "01",
			label: "DORSAL CREST",
			spec: "G3 continuous loft · mirror cast",
			d: "M 522,422 C 600,446 700,446 730,414 C 748,392 736,368 712,356 L 766,326 C 824,358 844,418 814,468 C 778,522 652,534 510,492 Z",
			anchor: [744, 434],
			elbow: [894, 386],
			align: "right",
		},
		{
			id: "bridge",
			code: "04",
			label: "HELIX RETURN",
			spec: "3D ear-scan profile · zero-pinch",
			d: "M 596,314 C 604,284 636,282 678,292 C 724,304 760,322 778,348 L 726,374 C 708,354 676,342 630,338 C 602,336 592,328 596,314 Z",
			anchor: [648, 314],
			elbow: [824, 214],
			align: "right",
		},
		{
			id: "mesh",
			code: "02",
			label: "ACOUSTIC MESH",
			spec: "Perforated aperture · Ø8.4mm",
			d: "M 424,420 A 34,34 0 1 0 492,420 A 34,34 0 1 0 424,420 Z",
			anchor: [458, 420],
			elbow: [274, 488],
			align: "left",
		},
		{
			id: "tip",
			code: "03",
			label: "RETENTION TIP",
			spec: "Pinch-free taper · anatomical seat",
			d: "M 390,368 A 36,28 0 1 0 462,368 A 36,28 0 1 0 390,368 Z",
			anchor: [424, 360],
			elbow: [260, 258],
			align: "left",
		},
	],
	"agent-harness": [
		{
			id: "ingress",
			code: "01",
			label: "ORCHESTRATOR",
			spec: "Ingress queue · token & depth gate",
			d: "M 332,248 L 398,214 L 464,248 L 464,292 L 398,326 L 332,292 Z",
			anchor: [398, 258],
			elbow: [236, 188],
			align: "left",
		},
		{
			id: "workers",
			code: "02",
			label: "WORKER LANES",
			spec: "4× bounded fan-out · causal edges",
			d: "M 484,296 L 606,232 L 872,380 L 748,444 Z",
			anchor: [652, 312],
			elbow: [830, 194],
			align: "right",
		},
		{
			id: "timeline",
			code: "03",
			label: "CHECKPOINT LOG",
			spec: "Append-only trace · resume cursor",
			d: "M 342,386 L 396,358 L 664,504 L 610,536 Z",
			anchor: [484, 466],
			elbow: [272, 558],
			align: "left",
		},
		{
			id: "verifier",
			code: "04",
			label: "MERGE VERIFIER",
			spec: "Consensus sink · patch synthesis",
			d: "M 758,452 L 826,416 L 892,452 L 892,508 L 826,544 L 758,508 Z",
			anchor: [834, 468],
			elbow: [962, 408],
			align: "right",
		},
	],
};

interface InteractivePlateProps {
	slug: string;
	src: string;
	alt: string;
	className?: string;
}

/**
 * Halftoned Y2K hardware/schematic plate with exact-contour SVG <g>
 * CAD sub-assembly highlights and leader-line callouts on hover or focus.
 */
export function InteractivePlate({
	slug,
	src,
	alt,
	className = "",
}: InteractivePlateProps) {
	const parts = CAD_ASSEMBLIES[slug] ?? [];
	const [activeId, setActiveId] = useState<string | null>(null);
	const activePart = parts.find((p) => p.id === activeId) ?? null;

	return (
		<div className={`relative w-full aspect-[16/10] select-none ${className}`}>
			<img
				src={src}
				alt={alt}
				width={1200}
				height={750}
				className="w-full h-full object-contain mix-blend-screen block pointer-events-none"
				draggable={false}
			/>

			{parts.length > 0 && (
				<svg
					viewBox="0 0 1200 750"
					preserveAspectRatio="xMidYMid meet"
					className="absolute inset-0 w-full h-full overflow-visible"
					role="img"
					aria-label={`${alt} interactive CAD assembly`}
					onMouseLeave={() => setActiveId(null)}
				>
					<defs>
						<filter
							id={`cad-glow-${slug}`}
							x="-15%"
							y="-15%"
							width="130%"
							height="130%"
						>
							<feDropShadow
								dx="0"
								dy="0"
								stdDeviation="3"
								floodColor="#FFFFFF"
								floodOpacity="0.85"
							/>
						</filter>
					</defs>

					{/* Exact-part-contour SVG <g> hit groups */}
					{parts.map((part) => {
						const isActive = part.id === activeId;
						const [ax, ay] = part.anchor;
						return (
							// biome-ignore lint/a11y/useSemanticElements: SVG <g> hit region inside <svg> cannot be an HTML <button>
							<g
								key={part.id}
								role="button"
								tabIndex={0}
								aria-label={`${part.code} ${part.label}: ${part.spec}`}
								className="cursor-crosshair outline-none"
								onMouseEnter={() => setActiveId(part.id)}
								onFocus={() => setActiveId(part.id)}
								onBlur={() =>
									setActiveId((prev) => (prev === part.id ? null : prev))
								}
								onClick={(e) => {
									if (window.matchMedia("(hover: none)").matches) {
										e.preventDefault();
										setActiveId((prev) => (prev === part.id ? null : part.id));
									}
								}}
								onKeyDown={(e) => {
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault();
										setActiveId((prev) => (prev === part.id ? null : part.id));
									} else if (e.key === "Escape") {
										setActiveId(null);
									}
								}}
							>
								<path
									d={part.d}
									fill={isActive ? "rgba(255,255,255,0.12)" : "transparent"}
									stroke={isActive ? "#FFFFFF" : "transparent"}
									strokeWidth={isActive ? 2.2 : 0}
									strokeLinejoin="round"
									strokeLinecap="round"
									filter={isActive ? `url(#cad-glow-${slug})` : undefined}
									className="transition-[fill,stroke] duration-150 ease-out motion-reduce:transition-none"
								/>

								{/* Subtle resting CAD datum node */}
								<circle
									cx={ax}
									cy={ay}
									r={isActive ? 5 : 3.2}
									fill={isActive ? "#FFFFFF" : "rgba(255,255,255,0.55)"}
									stroke={isActive ? "#002FFF" : "none"}
									strokeWidth={isActive ? 1.5 : 0}
									className="transition-all duration-150 ease-out motion-reduce:transition-none"
								/>
								{isActive && (
									<circle
										cx={ax}
										cy={ay}
										r={11}
										fill="none"
										stroke="rgba(255,255,255,0.65)"
										strokeWidth={1.2}
									/>
								)}
							</g>
						);
					})}

					{/* Active CAD leader line + callout tag */}
					{activePart &&
						(() => {
							const [ax, ay] = activePart.anchor;
							const [ex, ey] = activePart.elbow;
							const isRight = activePart.align === "right";
							const shelfEnd = isRight ? ex + 26 : ex - 26;
							const boxW = 248;
							const boxH = 54;
							const boxX = isRight ? shelfEnd : shelfEnd - boxW;
							const boxY = ey - boxH / 2;

							return (
								<g className="pointer-events-none">
									<polyline
										points={`${ax},${ay} ${ex},${ey} ${shelfEnd},${ey}`}
										fill="none"
										stroke="#FFFFFF"
										strokeWidth={1.6}
									/>
									<rect
										x={boxX}
										y={boxY}
										width={boxW}
										height={boxH}
										fill="#0022CC"
										fillOpacity={0.94}
										stroke="#FFFFFF"
										strokeWidth={1.4}
									/>
									<rect
										x={isRight ? boxX : boxX + boxW - 5}
										y={boxY}
										width={5}
										height={boxH}
										fill="#FFFFFF"
									/>
									<text
										x={isRight ? boxX + 14 : boxX + 12}
										y={boxY + 21}
										fill="#FFFFFF"
										fontSize="13"
										fontWeight="700"
										fontFamily="Ioskeley Mono, ui-monospace, monospace"
										letterSpacing="0.06em"
									>
										[{activePart.code}] {activePart.label}
									</text>
									<text
										x={isRight ? boxX + 14 : boxX + 12}
										y={boxY + 40}
										fill="rgba(255,255,255,0.78)"
										fontSize="11.5"
										fontFamily="Ioskeley Mono, ui-monospace, monospace"
									>
										{activePart.spec}
									</text>
								</g>
							);
						})()}
				</svg>
			)}
		</div>
	);
}
