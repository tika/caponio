import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { columns, revision, slugs } from "@/data/plates.json";
import { cn } from "@/lib/utils";

const spriteUrl = `/projects/plates-sprite.webp?v=${revision}`;
const rows = Math.ceil(slugs.length / columns);
const CadTurntable = lazy(() =>
	import("@/components/CadTurntable").then(({ CadTurntable }) => ({
		default: CadTurntable,
	})),
);

interface PlateSpriteProps {
	src: string;
	alt: string;
	className?: string;
}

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

function HardwareSpriteSlice({ slug, src, alt }: ProgressiveCadPlateProps) {
	const index = slugs.indexOf(slug);
	if (index === -1) {
		return <PlateSprite src={src} alt={alt} className="absolute inset-0" />;
	}

	preload(spriteUrl, { as: "image", type: "image/webp" });
	const x = ((index % columns) / Math.max(1, columns - 1)) * 100;
	const y = (Math.floor(index / columns) / Math.max(1, rows - 1)) * 100;
	return (
		<div
			role="img"
			aria-label={alt || undefined}
			aria-hidden={!alt}
			className="absolute inset-0 select-none pointer-events-none"
			style={{
				backgroundImage: `url(${spriteUrl})`,
				backgroundSize: `${columns * 100}% ${rows * 100}%`,
				backgroundPosition: `${x}% ${y}%`,
				backgroundRepeat: "no-repeat",
			}}
		/>
	);
}

export function ProgressiveCadPlate(props: ProgressiveCadPlateProps) {
	const { slug, alt, active, className } = props;
	const container = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);
	const [readySlug, setReadySlug] = useState<string>();
	const ready = readySlug === slug;

	// The mobile grid stays in the DOM on desktop, even when it's hidden.
	useEffect(() => {
		const element = container.current;
		if (!element) return;
		const observer = new IntersectionObserver((entries) => {
			const { isIntersecting } = entries[entries.length - 1];
			setVisible(isIntersecting);
			if (!isIntersecting) setReadySlug(undefined);
		});
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	return (
		<div ref={container} className={cn("relative size-full", className)}>
			{!ready && <HardwareSpriteSlice {...props} />}
			{visible && (
				<Suspense fallback={null}>
					<CadTurntable
						key={slug}
						slug={slug}
						alt={ready ? alt : ""}
						active={active}
						onReady={() => setReadySlug(slug)}
						className={ready ? "" : "opacity-0"}
					/>
				</Suspense>
			)}
		</div>
	);
}
