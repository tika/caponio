import { useEffect } from "react";

/**
 * Tracks fine-pointer movement outside React's render cycle and writes
 * smoothly damped light coordinates (--mx, --my, --sheen-angle, --tilt-x,
 * --tilt-y) to :root so brushed-silver type, machined plates, and the 3D
 * chrome mark catch light physically as the cursor moves.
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
		let ty = 0.28;
		let cx = tx;
		let cy = ty;
		let rafId = 0;

		const apply = () => {
			const dx = cx - 0.5;
			const dy = cy - 0.5;
			root.style.setProperty("--mx", `${(cx * 100).toFixed(2)}%`);
			root.style.setProperty("--my", `${(cy * 100).toFixed(2)}%`);
			root.style.setProperty("--sheen-x", `${(cx * 100).toFixed(2)}%`);
			root.style.setProperty(
				"--sheen-angle",
				`${(115 + dx * 55).toFixed(1)}deg`,
			);
			root.style.setProperty("--tilt-y", `${(dx * 16).toFixed(2)}deg`);
			root.style.setProperty("--tilt-x", `${(-dy * 14).toFixed(2)}deg`);
		};

		const tick = () => {
			cx += (tx - cx) * 0.08;
			cy += (ty - cy) * 0.08;
			apply();

			if (Math.abs(tx - cx) > 0.0008 || Math.abs(ty - cy) > 0.0008) {
				rafId = window.requestAnimationFrame(tick);
			} else {
				rafId = 0;
			}
		};

		const onPointerMove = (e: PointerEvent) => {
			if (e.pointerType !== "mouse") return;
			const w = window.innerWidth || 1;
			const h = window.innerHeight || 1;
			tx = Math.max(0, Math.min(1, e.clientX / w));
			ty = Math.max(0, Math.min(1, e.clientY / h));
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
