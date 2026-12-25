import type { ComponentType } from "react";
import { useCallback, useEffect, useState } from "react";

/**
 * Single crisp WebP sprite sheet containing all 8 project plates in a 4x2 grid
 * (1 HTTP request for instant first-ever paint before 3D hydrates).
 */
export const PLATES_SPRITE_URL = "/projects/plates-sprite.webp";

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

interface CadTurntableProps {
	slug: string;
	alt: string;
	active: boolean;
	className?: string;
	onReady?: () => void;
}

// Module-level cache: once the async 3D chunk loads once on first-ever visit,
// every subsequent project switch or route navigation mounts CadTurntable
// synchronously with zero sprite flash.
let cachedCadTurntable: ComponentType<CadTurntableProps> | null = null;
let loadPromise: Promise<ComponentType<CadTurntableProps>> | null = null;

function loadCadTurntable(): Promise<ComponentType<CadTurntableProps>> {
	if (cachedCadTurntable) return Promise.resolve(cachedCadTurntable);
	if (!loadPromise) {
		loadPromise = import("@/components/CadTurntable").then((m) => {
			cachedCadTurntable = m.CadTurntable;
			return m.CadTurntable;
		});
	}
	return loadPromise;
}

interface PlateSpriteProps {
	slug: string;
	alt: string;
	className?: string;
}

/**
 * Zero-JS frame-0 project plate rendered directly from the preloaded
 * single WebP sprite sheet (1 HTTP request for all 8 projects).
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
 * First-ever cold load: paints instantly from the preloaded WebP sprite sheet,
 * downloads the code-split 3D CadTurntable chunk on idle/hover, and swaps in once.
 * Every subsequent switch/navigation: mounts CadTurntable synchronously (zero flash).
 */
export function ProgressiveCadPlate({
	slug,
	alt,
	active,
	className = "",
}: ProgressiveCadPlateProps) {
	const [Turntable, setTurntable] =
		useState<ComponentType<CadTurntableProps> | null>(() => cachedCadTurntable);
	const [ready, setReady] = useState(() => cachedCadTurntable !== null);

	useEffect(() => {
		if (Turntable) return;

		let cancelled = false;
		const startLoad = () => {
			void loadCadTurntable().then((Comp) => {
				if (!cancelled) setTurntable(() => Comp);
			});
		};

		if (active) {
			startLoad();
			return () => {
				cancelled = true;
			};
		}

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
			const id = ric(startLoad, { timeout: 600 });
			return () => {
				cancelled = true;
				(
					window as Window & { cancelIdleCallback?: (id: number) => void }
				).cancelIdleCallback?.(id);
			};
		}

		const timer = window.setTimeout(startLoad, 120);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [active, Turntable]);

	const handleReady = useCallback(() => {
		setReady(true);
	}, []);

	// Once 3D is cached in memory, render it directly with zero sprite flash
	if (Turntable && ready) {
		return (
			<div className={`relative w-full h-full ${className}`}>
				<Turntable slug={slug} alt={alt} active={active} />
			</div>
		);
	}

	return (
		<div className={`relative w-full h-full ${className}`}>
			<PlateSprite slug={slug} alt={alt} className="absolute inset-0" />
			{Turntable && (
				<Turntable
					slug={slug}
					alt={alt}
					active={active}
					onReady={handleReady}
					className="relative opacity-0"
				/>
			)}
		</div>
	);
}
