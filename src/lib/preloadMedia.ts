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
		video.src = src;
		video.load();
		return;
	}

	const img = new Image();
	img.decoding = "async";
	img.src = src;
	void img.decode?.().catch(() => {});
}

export function preloadProjectMedia(
	project: Project,
	mode: "hero" | "all" = "hero",
): void {
	const sketch = projectSketchSrc(project);
	if (sketch) preloadMediaUrl(sketch);

	if (mode === "all") {
		for (const item of project.media) preloadMediaUrl(item.src);
		return;
	}

	const [hero, side] = project.media;
	preloadMediaUrl(hero.src);
	if (hero.view === "phone" && side) preloadMediaUrl(side.src);
}
