import { lazy, Suspense, useCallback, useEffect, useState } from "react";

/**
 * Single 15.2 KB 1-bit PNG sprite sheet containing all 8 project plates
 * in a 4x2 grid (McMaster-Carr style single-request first paint).
 */
export const PLATES_SPRITE_URL = "/projects/plates-sprite.png";

const SPRITE_INDEX: Record<string, [number, number]> = {
	opendose: [0, 0],
	"jumping-robot": [1, 0],
	"ear-cuff": [2, 0],
	"agent-harness": [3, 0],
	"haptic-rotary-dial": [0, 1],
	"tendon-gripper": [1, 1],
	"imu-telemetry-pod": [2, 1],
	"planar-linkage-solver": [3, 1],
};

const LazyCadTurntable = lazy(() =>
	import("@/components/CadTurntable").then((m) => ({
		default: m.CadTurntable,
	})),
);

interface PlateSpriteProps {
	slug: string;
	alt: string;
	className?: string;
}

/**
 * Zero-JS frame-0 project plate rendered directly from the preloaded
 * 15.2 KB single sprite sheet (1 HTTP request for all 8 projects).
 */
export function PlateSprite({ slug, alt, className = "" }: PlateSpriteProps) {
	const [col, row] = SPRITE_INDEX[slug] ?? [0, 0];
	const posX = (col / 3) * 100;
	const posY = row * 100;

	return (
		<div
			role="img"
			aria-label={alt}
			className={`w-full h-full select-none pointer-events-none ${className}`}
			style={{
				backgroundImage: `url(${PLATES_SPRITE_URL})`,
				backgroundSize: "400% 200%",
				backgroundPosition: `${posX}% ${posY}%`,
				backgroundRepeat: "no-repeat",
			}}
		/>
	);
}

interface ProgressiveCadPlateProps {
	slug: string;
	alt: string;
	active: boolean;
	className?: string;
}

/**
 * Frame 0: paints instantly from the preloaded 15.2 KB sprite sheet.
 * Progressive hydration: downloads the code-split WebGL2 3D CadTurntable chunk
 * on browser idle (or immediately on hover) and swaps in seamlessly with zero flash.
 */
export function ProgressiveCadPlate({
	slug,
	alt,
	active,
	className = "",
}: ProgressiveCadPlateProps) {
	const [hydrate3d, setHydrate3d] = useState(false);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		if (active) {
			setHydrate3d(true);
			return;
		}
		if (hydrate3d) return;

		const ric = (
			window as Window & {
				requestIdleCallback?: (
					cb: () => void,
					opts?: { timeout: number },
				) => number;
				cancelIdleCallback?: (id: number) => void;
			}
		).requestIdleCallback;

		if (typeof ric === "function") {
			const id = ric(() => setHydrate3d(true), { timeout: 1400 });
			return () => {
				(
					window as Window & { cancelIdleCallback?: (id: number) => void }
				).cancelIdleCallback?.(id);
			};
		}

		const timer = window.setTimeout(() => setHydrate3d(true), 250);
		return () => window.clearTimeout(timer);
	}, [active, hydrate3d]);

	const handleReady = useCallback(() => {
		setReady(true);
	}, []);

	return (
		<div className={`relative w-full h-full ${className}`}>
			<PlateSprite
				slug={slug}
				alt={alt}
				className={`absolute inset-0 transition-opacity duration-150 motion-reduce:transition-none ${
					ready ? "opacity-0" : "opacity-100"
				}`}
			/>
			{hydrate3d && (
				<Suspense fallback={null}>
					<LazyCadTurntable
						slug={slug}
						alt={alt}
						active={active}
						onReady={handleReady}
						className={`relative transition-opacity duration-150 motion-reduce:transition-none ${
							ready ? "opacity-100" : "opacity-0"
						}`}
					/>
				</Suspense>
			)}
		</div>
	);
}
