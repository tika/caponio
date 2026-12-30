import {
	ArrowLeft,
	ArrowRight,
	Maximize2,
	Pause,
	Play,
	X,
	ZoomIn,
	ZoomOut,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/data/projects";
import { isVideoMedia, preloadMediaUrl } from "@/lib/preloadMedia";

interface GalleryProps {
	media: Project["media"];
}

export function ProjectGallery({ media }: GalleryProps) {
	const [index, setIndex] = useState(0);
	const [zoomed, setZoomed] = useState(false);
	const [paused, setPaused] = useState(false);
	const dialog = useRef<HTMLDialogElement>(null);
	const videoRef = useRef<HTMLVideoElement>(null);
	const current = media[index];
	const isVideo = isVideoMedia(current.src);
	const step = (by: number) => {
		setZoomed(false);
		setPaused(false);
		setIndex((i) => (i + by + media.length) % media.length);
	};
	const togglePlay = () => {
		const el = videoRef.current;
		if (!el) return;
		if (el.paused) {
			void el.play();
			setPaused(false);
		} else {
			el.pause();
			setPaused(true);
		}
	};
	const phones = !isVideo && current.view === "phone";

	useEffect(() => {
		if (media.length < 2) return;
		preloadMediaUrl(media[(index + 1) % media.length].src);
		preloadMediaUrl(media[(index - 1 + media.length) % media.length].src);
		if (phones) preloadMediaUrl(media[(index + 2) % media.length].src);
	}, [index, media, phones]);
	const renderControls = (inDialog: boolean) => (
		<div className="gallery-bar flex items-center justify-between gap-4 border-t border-white/20 pt-2 text-xs">
			<span
				aria-live="polite"
				aria-atomic="true"
				className="flex min-w-0 items-center gap-3"
			>
				<span className="shrink-0 text-white/75 tabular-nums">
					{String(index + 1).padStart(2, "0")} /{" "}
					{String(media.length).padStart(2, "0")}
				</span>
				<span className="truncate">{current.caption}</span>
			</span>
			<div className="flex shrink-0 items-center gap-1">
				{!inDialog && isVideo && (
					<button
						type="button"
						aria-label={paused ? "Play video" : "Pause video"}
						className="gallery-control"
						onClick={togglePlay}
					>
						<span className="icon-swap" aria-hidden="true">
							<span className="icon-swap-item" data-active={paused}>
								<Play size={15} />
							</span>
							<span className="icon-swap-item" data-active={!paused}>
								<Pause size={15} />
							</span>
						</span>
					</button>
				)}
				{media.length > 1 && (
					<>
						<button
							type="button"
							aria-label="Previous media"
							className="gallery-control"
							onClick={() => step(-1)}
						>
							<ArrowLeft size={16} />
						</button>
						<button
							type="button"
							aria-label="Next media"
							className="gallery-control"
							onClick={() => step(1)}
						>
							<ArrowRight size={16} />
						</button>
					</>
				)}
				{!inDialog && (
					<button
						type="button"
						aria-label={`Enlarge ${isVideo ? "video" : "image"} / ${current.caption}`}
						className="gallery-control"
						onClick={() => dialog.current?.showModal()}
					>
						<Maximize2 size={15} />
					</button>
				)}
			</div>
		</div>
	);
	return (
		<section aria-label="Project media" className="project-gallery min-w-0">
			<button
				type="button"
				className="gallery-stage"
				data-view={current.view}
				aria-label={`Enlarge ${isVideo ? "video" : "image"} / ${current.caption}`}
				onClick={() => dialog.current?.showModal()}
			>
				{isVideo ? (
					<video
						ref={videoRef}
						key={current.src}
						className="gallery-video"
						src={current.src}
						aria-label={current.alt}
						autoPlay
						loop
						muted
						playsInline
					/>
				) : (
					<img
						className="gallery-image"
						src={current.src}
						alt={current.alt}
						fetchPriority="high"
						decoding="sync"
					/>
				)}
				{phones && (
					<img
						className="phone-side"
						src={media[(index + 1) % media.length].src}
						alt=""
						fetchPriority="high"
						decoding="sync"
					/>
				)}
			</button>
			{renderControls(false)}
			<dialog
				ref={dialog}
				className="gallery-dialog"
				aria-label="Full-size project media"
				onClose={() => setZoomed(false)}
				onKeyDown={(e) => {
					if (zoomed) return;
					if (e.key === "ArrowLeft") step(-1);
					if (e.key === "ArrowRight") step(1);
				}}
			>
				<div className="flex flex-col h-full">
					<div className="flex justify-end gap-1">
						{!isVideo && (
							<button
								type="button"
								className="gallery-control"
								onClick={() => setZoomed(!zoomed)}
								aria-label={zoomed ? "Fit image" : "Zoom in"}
							>
								<span className="icon-swap" aria-hidden="true">
									<span className="icon-swap-item" data-active={zoomed}>
										<ZoomOut size={20} />
									</span>
									<span className="icon-swap-item" data-active={!zoomed}>
										<ZoomIn size={20} />
									</span>
								</span>
							</button>
						)}
						<button
							type="button"
							aria-label="Close full-size media"
							onClick={() => dialog.current?.close()}
							className="gallery-control"
						>
							<X size={20} />
						</button>
					</div>
					<div
						className="min-h-0 flex-1 overflow-auto flex items-center justify-center"
						key={current.src}
						tabIndex={zoomed ? 0 : undefined}
					>
						{isVideo ? (
							<video
								src={current.src}
								aria-label={current.alt}
								controls
								autoPlay
								loop
								muted
								playsInline
								className="size-full object-contain"
							/>
						) : (
							<img
								src={current.src}
								alt={current.alt}
								className={
									zoomed
										? "mx-auto min-h-[125%] max-w-none"
										: "size-full object-contain"
								}
							/>
						)}
					</div>
					{renderControls(true)}
				</div>
			</dialog>
		</section>
	);
}
