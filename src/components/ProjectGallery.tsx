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
import { isVideoMedia, preloadMediaUrl } from "@/lib/preloadMedia";

interface GalleryProps {
	media: Project["media"];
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
	const [enlarged, setEnlarged] = useState(false);
	const [zoomed, setZoomed] = useState(false);
	const [paused, setPaused] = useState(true);
	const stage = useRef<HTMLButtonElement>(null);
	const dialog = useRef<HTMLDialogElement>(null);
	const viewer = useRef<HTMLDivElement>(null);
	const videoRef = useRef<HTMLVideoElement>(null);
	const current = media[index];
	const isVideo = isVideoMedia(current.src);
	const phones = !isVideo && current.view === "phone";
	const step = (by: number) => {
		setZoomed(false);
		setIndex((i) => (i + by + media.length) % media.length);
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
						onClick={enlarge}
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
				ref={stage}
				type="button"
				className="gallery-stage"
				data-view={current.view}
				aria-label={`Enlarge ${isVideo ? "video" : "image"} / ${current.caption}`}
				onClick={enlarge}
			>
				{isVideo ? (
					<video
						key={current.src}
						ref={attachPlayer}
						className={enlarged ? "size-full object-contain" : "gallery-video"}
						aria-label={current.alt}
						src={current.src}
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
						ref={viewer}
						className="min-h-0 flex-1 overflow-auto flex items-center justify-center"
						tabIndex={zoomed ? 0 : undefined}
					>
						{enlarged && !isVideo && (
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
