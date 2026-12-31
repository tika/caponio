import { type Project, projectSketchSrc } from "@/data/projects";

const loaded = new Set<string>();
const inflight = new Map<string, Promise<void>>();
// Keep decoded Image objects alive so browsers retain warm bitmaps across flips.
const retainedImages = new Map<string, HTMLImageElement>();

export function isVideoMedia(src: string): boolean {
	return /\.(mp4|webm)(\?.*)?$/i.test(src);
}

export function isMediaReady(src: string): boolean {
	return isVideoMedia(src) || loaded.has(src);
}

export function preloadMediaUrl(src: string): Promise<void> {
	if (typeof window === "undefined") return Promise.resolve();
	if (loaded.has(src)) return Promise.resolve();
	const pending = inflight.get(src);
	if (pending) return pending;

	if (isVideoMedia(src)) {
		const video = document.createElement("video");
		video.preload = "metadata";
		video.muted = true;
		video.onerror = () => loaded.delete(src);
		video.src = src;
		video.load();
		loaded.add(src);
		return Promise.resolve();
	}

	const promise = new Promise<void>((resolve) => {
		const img = new Image();
		img.decoding = "async";
		let settled = false;

		const finish = (ok: boolean) => {
			if (settled) return;
			settled = true;
			img.onload = null;
			img.onerror = null;
			inflight.delete(src);
			if (ok) {
				loaded.add(src);
				retainedImages.set(src, img);
			}
			resolve();
		};

		const decodeAndFinish = () => {
			if (typeof img.decode === "function") {
				void img
					.decode()
					.then(() => finish(true))
					.catch(() => finish(true));
			} else {
				finish(true);
			}
		};

		img.onload = decodeAndFinish;
		img.onerror = () => finish(false);
		img.src = src;

		if (img.complete && img.naturalWidth > 0) {
			decodeAndFinish();
		}
	});

	inflight.set(src, promise);
	return promise;
}

export function preloadProjectMedia(project: Project): void {
	const sketch = projectSketchSrc(project);
	if (sketch) void preloadMediaUrl(sketch);

	for (const item of project.media) {
		void preloadMediaUrl(item.src);
	}
}
