import { type Project, projectSketchSrc } from "@/data/projects";

const preloaded = new Set<string>();

export function isVideoMedia(src: string): boolean {
	return /\.(mp4|webm)(\?.*)?$/i.test(src);
}

export function preloadMediaUrl(src: string): void {
	if (typeof window === "undefined" || preloaded.has(src)) return;
	preloaded.add(src);

	if (isVideoMedia(src)) {
		const video = document.createElement("video");
		video.preload = "metadata";
		video.muted = true;
		video.onerror = () => preloaded.delete(src);
		video.src = src;
		video.load();
		return;
	}

	const img = new Image();
	img.decoding = "async";
	img.onerror = () => preloaded.delete(src);
	img.src = src;
	void img.decode?.().catch(() => preloaded.delete(src));
}

export function preloadProjectMedia(project: Project): void {
	const sketch = projectSketchSrc(project);
	if (sketch) preloadMediaUrl(sketch);

	const [hero, side] = project.media;
	preloadMediaUrl(hero.src);
	if (hero.view === "phone" && side) preloadMediaUrl(side.src);
}
