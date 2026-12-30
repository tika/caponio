import { useState } from "react";
import type { CalloutShape, ProjectCallout } from "@/data/projects";
import { cn } from "@/lib/utils";

const PLATE_W = 1200;
const PLATE_H = 750;
const MARGIN_X = 16;
const MARGIN_Y = 20;

interface ResolvedCallout {
	callout: ProjectCallout;
	d: string;
	anchor: [number, number];
	elbow: [number, number];
	align: "left" | "right";
}

function clamp(v: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, v));
}

function shapeToPathAndAnchor(
	shape: CalloutShape,
	side: "left" | "right" | "top" | "bottom",
): { d: string; anchor: [number, number] } {
	if ("rect" in shape) {
		const [x, y, w, h] = shape.rect;
		const d = `M ${x},${y} H ${x + w} V ${y + h} H ${x} Z`;
		switch (side) {
			case "top":
				return { d, anchor: [x + w / 2, y] };
			case "bottom":
				return { d, anchor: [x + w / 2, y + h] };
			case "left":
				return { d, anchor: [x, y + h / 2] };
			case "right":
				return { d, anchor: [x + w, y + h / 2] };
		}
	}
	if ("ellipse" in shape) {
		const [cx, cy, rx, ry] = shape.ellipse;
		const d = `M ${cx - rx},${cy} A ${rx},${ry} 0 1 0 ${cx + rx},${cy} A ${rx},${ry} 0 1 0 ${cx - rx},${cy} Z`;
		switch (side) {
			case "top":
				return { d, anchor: [cx, cy - ry] };
			case "bottom":
				return { d, anchor: [cx, cy + ry] };
			case "left":
				return { d, anchor: [cx - rx, cy] };
			case "right":
				return { d, anchor: [cx + rx, cy] };
		}
	}
	return { d: shape.path, anchor: shape.anchor };
}

function resolveCallout(callout: ProjectCallout): ResolvedCallout {
	const side =
		callout.side ??
		("rect" in callout.shape
			? callout.shape.rect[0] + callout.shape.rect[2] / 2 < PLATE_W / 2
				? "left"
				: "right"
			: "right");
	const { d, anchor } = shapeToPathAndAnchor(callout.shape, side);
	const [ax, ay] = anchor;

	const boxW = Math.round(callout.label.length * 8.2 + 24);
	const shelfLen = 22;

	let align: "left" | "right";
	if (side === "left") {
		align = "left";
	} else if (side === "right") {
		align = "right";
	} else {
		// For top/bottom callouts, extend toward the side with more horizontal room
		align = ax > PLATE_W * 0.65 ? "left" : "right";
	}

	let elbow: [number, number];
	if (callout.elbow) {
		elbow = callout.elbow;
	} else if (side === "top") {
		const dir = align === "right" ? 1 : -1;
		elbow = [
			clamp(
				ax + dir * 42,
				MARGIN_X + boxW + shelfLen,
				PLATE_W - MARGIN_X - boxW - shelfLen,
			),
			clamp(ay - 54, MARGIN_Y + 14, PLATE_H - MARGIN_Y - 14),
		];
	} else if (side === "bottom") {
		const dir = align === "right" ? 1 : -1;
		elbow = [
			clamp(
				ax + dir * 42,
				MARGIN_X + boxW + shelfLen,
				PLATE_W - MARGIN_X - boxW - shelfLen,
			),
			clamp(ay + 54, MARGIN_Y + 14, PLATE_H - MARGIN_Y - 14),
		];
	} else {
		const dir = align === "right" ? 1 : -1;
		elbow = [
			clamp(
				ax + dir * 96,
				align === "left" ? MARGIN_X + boxW + shelfLen : MARGIN_X,
				align === "right"
					? PLATE_W - MARGIN_X - boxW - shelfLen
					: PLATE_W - MARGIN_X,
			),
			clamp(ay - 36, MARGIN_Y + 14, PLATE_H - MARGIN_Y - 14),
		];
	}

	return { callout, d, anchor, elbow, align };
}

interface InteractivePlateProps {
	src: string;
	alt: string;
	callouts?: ProjectCallout[];
	onSelectPart?: (callout: ProjectCallout) => void;
	className?: string;
}

/**
 * Halftoned Y2K hardware/schematic plate with data-driven SVG callout regions,
 * auto-routed 45° drafting leader lines, and optional click-to-scroll to notes.
 */
export function InteractivePlate({
	src,
	alt,
	callouts = [],
	onSelectPart,
	className = "",
}: InteractivePlateProps) {
	const parts = callouts.map(resolveCallout);
	const [activeId, setActiveId] = useState<string | null>(null);
	const activePart = parts.find((p) => p.callout.id === activeId) ?? null;

	const activatePart = (callout: ProjectCallout) => {
		if (callout.noteId && onSelectPart) {
			onSelectPart(callout);
		}
	};

	return (
		<div className={`relative w-full aspect-[16/10] select-none ${className}`}>
			<img
				src={src}
				alt={alt}
				width={PLATE_W}
				height={PLATE_H}
				className="w-full h-full object-contain mix-blend-screen block pointer-events-none"
				draggable={false}
			/>

			{parts.length > 0 && (
				<svg
					viewBox={`0 0 ${PLATE_W} ${PLATE_H}`}
					preserveAspectRatio="xMidYMid meet"
					className={cn(
						"absolute inset-0 size-full overflow-visible",
						onSelectPart && "hidden lg:block",
					)}
					aria-label="Plate callouts"
					onMouseLeave={() => setActiveId(null)}
				>
					{parts.map(({ callout, d, anchor }) => {
						const isActive = callout.id === activeId;
						const hasLink = Boolean(callout.noteId && onSelectPart);
						const [ax, ay] = anchor;
						const dotSize = isActive ? 6 : 4;
						return (
							// biome-ignore lint/a11y/useSemanticElements: SVG <g> hit region inside <svg> cannot be an HTML <button>
							<g
								key={callout.id}
								role="button"
								tabIndex={0}
								aria-label={
									hasLink ? `${callout.label}, jump to note` : callout.label
								}
								className={
									hasLink
										? "cursor-pointer outline-none"
										: "cursor-crosshair outline-none"
								}
								onMouseEnter={() => setActiveId(callout.id)}
								onFocus={() => setActiveId(callout.id)}
								onBlur={() =>
									setActiveId((prev) => (prev === callout.id ? null : prev))
								}
								onClick={(e) => {
									if (hasLink) {
										e.preventDefault();
										setActiveId(callout.id);
										activatePart(callout);
										return;
									}
									if (window.matchMedia("(hover: none)").matches) {
										e.preventDefault();
										setActiveId((prev) =>
											prev === callout.id ? null : callout.id,
										);
									}
								}}
								onKeyDown={(e) => {
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault();
										if (hasLink) {
											setActiveId(callout.id);
											activatePart(callout);
										} else {
											setActiveId((prev) =>
												prev === callout.id ? null : callout.id,
											);
										}
									} else if (e.key === "Escape") {
										setActiveId(null);
									}
								}}
							>
								<path
									d={d}
									fill={isActive ? "rgba(255,255,255,0.08)" : "transparent"}
									stroke={isActive ? "rgba(255,255,255,0.9)" : "transparent"}
									strokeWidth={isActive ? 1.4 : 0}
									strokeLinejoin="miter"
									className="transition-[fill,stroke] duration-150 ease-out motion-reduce:transition-none"
								/>

								{/* Crisp square drafting datum tick */}
								<rect
									x={ax - dotSize / 2}
									y={ay - dotSize / 2}
									width={dotSize}
									height={dotSize}
									fill={isActive ? "#FFFFFF" : "rgba(255,255,255,0.5)"}
									className="transition-opacity duration-150 ease-out motion-reduce:transition-none"
								/>
							</g>
						);
					})}

					{/* Active CAD leader line + minimal inverted label tag */}
					{activePart &&
						(() => {
							const { callout, anchor, elbow, align } = activePart;
							const [ax, ay] = anchor;
							const [ex, ey] = elbow;
							const isRight = align === "right";
							const labelText =
								callout.noteId && onSelectPart
									? `${callout.label} ↓`
									: callout.label;
							const shelfEnd = isRight ? ex + 22 : ex - 22;
							const boxW = Math.round(labelText.length * 8.2 + 24);
							const boxH = 28;
							const boxX = clamp(
								isRight ? shelfEnd : shelfEnd - boxW,
								MARGIN_X,
								PLATE_W - MARGIN_X - boxW,
							);
							const boxY = clamp(
								ey - boxH / 2,
								MARGIN_Y,
								PLATE_H - MARGIN_Y - boxH,
							);

							return (
								<g className="pointer-events-none">
									<polyline
										points={`${ax},${ay} ${ex},${ey} ${isRight ? boxX : boxX + boxW},${ey}`}
										fill="none"
										stroke="#FFFFFF"
										strokeWidth={1.4}
									/>
									<rect
										x={boxX}
										y={boxY}
										width={boxW}
										height={boxH}
										fill="#FFFFFF"
									/>
									<text
										x={boxX + boxW / 2}
										y={boxY + 18}
										textAnchor="middle"
										fill="var(--ground)"
										fontSize="12.5"
										fontWeight="500"
										fontFamily="Ioskeley Mono, ui-monospace, monospace"
									>
										{labelText}
									</text>
								</g>
							);
						})()}
				</svg>
			)}
		</div>
	);
}
