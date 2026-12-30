import {
	ArrowLeft,
	ArrowRight,
	Maximize2,
	X,
	ZoomIn,
	ZoomOut,
} from "lucide-react";
import { useRef, useState } from "react";
import type { Project } from "@/data/projects";

interface GalleryProps {
	media: Project["media"];
}

export function ProjectGallery({ media }: GalleryProps) {
	const [index, setIndex] = useState(0);
	const [zoomed, setZoomed] = useState(false);
	const dialog = useRef<HTMLDialogElement>(null);
	const current = media[index];
	const step = (by: number) => {
		setZoomed(false);
		setIndex((i) => (i + by + media.length) % media.length);
	};
	const phones = current.view === "phone";
	const controls = (
		<div className="flex items-center justify-between gap-2 text-xs">
			<span
				aria-live="polite"
				aria-atomic="true"
				className="flex gap-3 items-center"
			>
				<span className="shrink-0 tabular-nums">
					{String(index + 1).padStart(2, "0")} /{" "}
					{String(media.length).padStart(2, "0")}
				</span>
				<span>{current.caption}</span>
			</span>
			<div className="flex shrink-0">
				<button
					type="button"
					aria-label="Previous image"
					className="gallery-control"
					onClick={() => step(-1)}
				>
					<ArrowLeft size={17} />
				</button>
				<button
					type="button"
					aria-label="Next image"
					className="gallery-control"
					onClick={() => step(1)}
				>
					<ArrowRight size={17} />
				</button>
			</div>
		</div>
	);
	return (
		<section aria-label="Project images" className="project-gallery min-w-0">
			<button
				type="button"
				className="gallery-stage"
				data-view={current.view}
				aria-label={`Enlarge image / ${current.caption}`}
				onClick={() => dialog.current?.showModal()}
			>
				<img className="gallery-image" src={current.src} alt={current.alt} />
				{phones && (
					<img
						className="phone-side"
						src={media[(index + 1) % media.length].src}
						alt=""
					/>
				)}
				<span className="gallery-expand">
					<Maximize2 size={15} />
				</span>
			</button>
			{controls}
			<dialog
				ref={dialog}
				className="gallery-dialog"
				aria-label="Full-size project images"
				onClose={() => setZoomed(false)}
				onKeyDown={(e) => {
					if (zoomed) return;
					if (e.key === "ArrowLeft") step(-1);
					if (e.key === "ArrowRight") step(1);
				}}
			>
				<div className="flex flex-col h-full">
					<div className="flex justify-end">
						<button
							type="button"
							className="gallery-control"
							onClick={() => setZoomed(!zoomed)}
							aria-label={zoomed ? "Fit image" : "Zoom in"}
						>
							{zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
						</button>
						<button
							type="button"
							aria-label="Close full-size image"
							onClick={() => dialog.current?.close()}
							className="gallery-control"
						>
							<X size={20} />
						</button>
					</div>
					<div
						className="min-h-0 flex-1 overflow-auto"
						key={current.src}
						tabIndex={zoomed ? 0 : undefined}
					>
						<img
							src={current.src}
							alt={current.alt}
							className={
								zoomed
									? "mx-auto min-h-[125%] max-w-none"
									: "size-full object-contain"
							}
						/>
					</div>
					{controls}
				</div>
			</dialog>
		</section>
	);
}
