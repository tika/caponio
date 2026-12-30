import type { ComponentType } from "react";
import { useCallback, useEffect, useState } from "react";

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
			className={`w-full h-full object-contain select-none pointer-events-none ${className}`}
		/>
	);
}

interface ProgressiveCadPlateProps extends PlateSpriteProps {
	slug: string;
	active: boolean;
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
		<div className={`relative w-full h-full ${className}`}>
			{!ready && (
				<PlateSprite src={src} alt={alt} className="absolute inset-0" />
			)}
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
