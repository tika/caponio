import type { ComponentType } from "react";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Preloaded hardware plates shown before the 3D turntable hydrates. */
export const PLATES_SPRITE_URL = "/projects/plates-sprite.webp";

// scripts/build-plate-sprite.py reads the grid and tile coordinates below.
export const SPRITE_GRID = { cols: 3, rows: 2 } as const;
export const HARDWARE_SPRITE_INDEX: Record<string, [number, number]> = {
	posefit: [0, 0],
	am200: [1, 0],
	"cable-robot": [2, 0],
	opendose: [0, 1],
	canis: [1, 1],
	"ear-wearable": [2, 1],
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
	src: string;
	alt: string;
	className?: string;
}

/** The same plate serves as a thumbnail and a fallback on devices without WebGL2. */
export function PlateSprite({ src, alt, className = "" }: PlateSpriteProps) {
	return (
		<img
			src={src}
			alt={alt}
			width={1200}
			height={750}
			draggable={false}
			className={cn(
				"size-full object-contain select-none pointer-events-none",
				className,
			)}
		/>
	);
}

interface ProgressiveCadPlateProps extends PlateSpriteProps {
	slug: string;
	active: boolean;
}

function HardwareSpriteSlice({
	slug,
	alt,
	className = "",
}: {
	slug: string;
	alt: string;
	className?: string;
}) {
	const coords = HARDWARE_SPRITE_INDEX[slug];
	if (!coords) return null;
	const [col, row] = coords;
	const posX = SPRITE_GRID.cols > 1 ? (col / (SPRITE_GRID.cols - 1)) * 100 : 0;
	const posY = SPRITE_GRID.rows > 1 ? (row / (SPRITE_GRID.rows - 1)) * 100 : 0;

	const style = {
		backgroundImage: `url(${PLATES_SPRITE_URL})`,
		backgroundSize: `${SPRITE_GRID.cols * 100}% ${SPRITE_GRID.rows * 100}%`,
		backgroundPosition: `${posX}% ${posY}%`,
		backgroundRepeat: "no-repeat",
	};

	const classes = cn("size-full select-none pointer-events-none", className);

	if (!alt) {
		return <div aria-hidden="true" className={classes} style={style} />;
	}

	return <div role="img" aria-label={alt} className={classes} style={style} />;
}

export function ProgressiveCadPlate({
	src,
	slug,
	alt,
	active,
	className = "",
}: ProgressiveCadPlateProps) {
	const [Turntable, setTurntable] =
		useState<ComponentType<CadTurntableProps> | null>(() => cachedCadTurntable);
	const [ready, setReady] = useState(false);
	const hasSprite = slug in HARDWARE_SPRITE_INDEX;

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

	return (
		<div className={cn("relative size-full", className)}>
			{!ready &&
				(hasSprite ? (
					<HardwareSpriteSlice
						slug={slug}
						alt={alt}
						className="absolute inset-0"
					/>
				) : (
					<PlateSprite src={src} alt={alt} className="absolute inset-0" />
				))}
			{Turntable && (
				<Turntable
					slug={slug}
					alt={ready ? alt : ""}
					active={active}
					onReady={handleReady}
					className={ready ? "" : "opacity-0"}
				/>
			)}
		</div>
	);
}
