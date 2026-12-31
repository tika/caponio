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
import { useCallback, useEffect, useRef, useState } from "react";
import type { Project } from "@/data/projects";
import {
	isMediaReady,
	isVideoMedia,
	preloadMediaUrl,
} from "@/lib/preloadMedia";

interface GalleryProps {
	media: Project["media"];
}

function slideImageUrls(media: Project["media"], idx: number): string[] {
	const item = media[idx];
	if (!item || isVideoMedia(item.src)) return [];
	if (item.view === "phone" && media.length > 1) {
		const side = media[(idx + 1) % media.length];
		return side && !isVideoMedia(side.src) ? [item.src, side.src] : [item.src];
	}
	return [item.src];
}

function isSlideReady(media: Project["media"], idx: number): boolean {
	return slideImageUrls(media, idx).every(isMediaReady);
}

// Moving the existing player keeps the current frame and playback position.
function movePlayer(video: HTMLVideoElement, target: HTMLElement) {
	if (target.moveBefore) {
		target.moveBefore(video, null);
		return;
	}
	const playing = !video.paused;
	target.append(video);
	if (playing) playVideo(video);
}

function playVideo(video: HTMLVideoElement) {
	void video.play().catch((error: DOMException) => {
		if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
			console.error("Gallery video playback failed", error);
		}
	});
}

export function ProjectGallery({ media }: GalleryProps) {
	const [index, setIndex] = useState(0);
	const [renderedIndex, setRenderedIndex] = useState(0);
	const [enlarged, setEnlarged] = useState(false);
	const [zoomed, setZoomed] = useState(false);
	const [paused, setPaused] = useState(true);
	const stage = useRef<HTMLButtonElement>(null);
	const dialog = useRef<HTMLDialogElement>(null);
	const viewer = useRef<HTMLDivElement>(null);
	const videoRef = useRef<HTMLVideoElement>(null);
	const current = media[index];
	const shown = media[renderedIndex] ?? current;
	const shownIsVideo = isVideoMedia(shown.src);
	const shownPhones = !shownIsVideo && shown.view === "phone";
	const shownSide = shownPhones
		? media[(renderedIndex + 1) % media.length]
		: null;
	const step = (by: number) => {
		setZoomed(false);
		const next = (index + by + media.length) % media.length;
		setIndex(next);
		if (isSlideReady(media, next)) {
			setRenderedIndex(next);
		}
	};
	const enlarge = () => {
		if (enlarged) return;
		const inline = stage.current;
		if (inline) inline.style.minHeight = `${inline.offsetHeight}px`;
		dialog.current?.showModal();
		setEnlarged(true);
	};
	const attachPlayer = useCallback(
		(video: HTMLVideoElement | null) => {
			if (!video) return;
			videoRef.current = video;
			setPaused(video.paused);
			const inline = video.parentElement;
			if (enlarged && viewer.current) movePlayer(video, viewer.current);
			return () => {
				// Restore React's parent before it removes or reuses the player.
				if (inline && enlarged) movePlayer(video, inline);
				videoRef.current = null;
			};
		},
		[enlarged],
	);
	const togglePlay = () => {
		const video = videoRef.current;
		if (!video) return;
		if (video.paused) playVideo(video);
		else video.pause();
	};

	// Eagerly preload every slide in this gallery on mount, prioritizing slides
	// closest to the starting slide so rapid flipping never hits an unloaded image.
	useEffect(() => {
		if (media.length === 0) return;
		const order: number[] = [0];
		for (let offset = 1; offset < media.length; offset++) {
			const fwd = offset;
			const bwd = media.length - offset;
			if (!order.includes(fwd)) order.push(fwd);
			if (!order.includes(bwd)) order.push(bwd);
		}
		for (const idx of order) {
			void preloadMediaUrl(media[idx].src);
		}
	}, [media]);

	// Wait until the target slide's images are decoded before swapping the stage,
	// preventing stale images from adopting the next slide's view transform or
	// collapsing the stage while decoding.
	useEffect(() => {
		if (renderedIndex === index) return;
		const urls = slideImageUrls(media, index);
		if (urls.every(isMediaReady)) {
			setRenderedIndex(index);
			return;
		}
		let cancelled = false;
		void Promise.all(urls.map(preloadMediaUrl)).then(() => {
			if (!cancelled) setRenderedIndex(index);
		});
		return () => {
			cancelled = true;
		};
	}, [index, renderedIndex, media]);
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
				{!inDialog && shownIsVideo && (
					<button
						type="button"
						aria-label={paused ? "Play video" : "Pause video"}
						className="gallery-control"
						onClick={togglePlay}
					>
						<span className="icon-swap" aria-hidden="true">
							<span className="icon-swap-item" data-active={paused}>
								<Play size={16} />
							</span>
							<span className="icon-swap-item" data-active={!paused}>
								<Pause size={16} />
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
						aria-label={`Enlarge ${shownIsVideo ? "video" : "image"} / ${current.caption}`}
						className="gallery-control"
						onClick={enlarge}
					>
						<Maximize2 size={16} />
					</button>
				)}
			</div>
		</div>
	);
	return (
		<section aria-label="Project media" className="project-gallery min-w-0">
			<button
				ref={stage}
				type="button"
				className="gallery-stage"
				data-view={shown.view}
				aria-label={`Enlarge ${shownIsVideo ? "video" : "image"} / ${current.caption}`}
				onClick={enlarge}
			>
				{shownIsVideo ? (
					<video
						key={shown.src}
						ref={attachPlayer}
						className={enlarged ? "size-full object-contain" : "gallery-video"}
						aria-label={shown.alt}
						src={shown.src}
						muted
						loop
						playsInline
						autoPlay
						controls={enlarged}
						onPlay={() => setPaused(false)}
						onPause={() => setPaused(true)}
					/>
				) : (
					<img
						key={shown.src}
						className="gallery-image"
						src={shown.src}
						alt={shown.alt}
						fetchPriority="high"
						decoding="sync"
					/>
				)}
				{shownSide && (
					<img
						key={shownSide.src}
						className="phone-side"
						src={shownSide.src}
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
				onClose={(event) => {
					if (event.currentTarget.open) return;
					if (stage.current) stage.current.style.minHeight = "";
					setEnlarged(false);
					setZoomed(false);
				}}
				onKeyDown={(e) => {
					if (zoomed) return;
					if (e.key === "ArrowLeft") step(-1);
					if (e.key === "ArrowRight") step(1);
				}}
			>
				<div className="flex flex-col h-full">
					<div className="flex justify-end gap-1">
						{!shownIsVideo && (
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
						ref={viewer}
						className="min-h-0 flex-1 overflow-auto flex items-center justify-center"
						tabIndex={zoomed ? 0 : undefined}
					>
						{enlarged && !shownIsVideo && (
							<img
								key={shown.src}
								src={shown.src}
								alt={shown.alt}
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
