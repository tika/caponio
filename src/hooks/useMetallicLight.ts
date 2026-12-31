import { useEffect } from "react";

/**
 * Tracks fine-pointer movement outside React's render cycle and writes
 * smoothly damped sheen coordinates (--sheen-x, --sheen-angle) to :root so
 * brushed-silver plates catch light as the cursor moves.
 * Stops its rAF loop automatically when settled and is a no-op under
 * prefers-reduced-motion or coarse (touch) pointers.
 */
export function useMetallicLight() {
	useEffect(() => {
		if (typeof window === "undefined") return;
		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		const finePointer = window.matchMedia(
			"(hover: hover) and (pointer: fine)",
		).matches;
		if (reduced || !finePointer) return;

		const root = document.documentElement;
		let tx = 0.72;
		let cx = tx;
		let rafId = 0;

		const apply = () => {
			const dx = cx - 0.5;
			root.style.setProperty("--sheen-x", `${(cx * 100).toFixed(2)}%`);
			root.style.setProperty(
				"--sheen-angle",
				`${(115 + dx * 55).toFixed(1)}deg`,
			);
		};

		const tick = () => {
			cx += (tx - cx) * 0.08;
			apply();

			if (Math.abs(tx - cx) > 0.0008) {
				rafId = window.requestAnimationFrame(tick);
			} else {
				rafId = 0;
			}
		};

		const onPointerMove = (e: PointerEvent) => {
			if (e.pointerType !== "mouse") return;
			const w = window.innerWidth || 1;
			tx = Math.max(0, Math.min(1, e.clientX / w));
			if (!rafId) {
				rafId = window.requestAnimationFrame(tick);
			}
		};

		apply();
		window.addEventListener("pointermove", onPointerMove, { passive: true });

		return () => {
			window.removeEventListener("pointermove", onPointerMove);
			if (rafId) window.cancelAnimationFrame(rafId);
		};
	}, []);
}
