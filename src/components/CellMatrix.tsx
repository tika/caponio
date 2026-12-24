import { useEffect, useRef } from "react";

interface CellMatrixProps {
	active: boolean;
	seed: string;
}

function hashSeed(str: string): number {
	let h = 2166136261;
	for (let i = 0; i < str.length; i++) {
		h ^= str.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

function mulberry32(a: number) {
	let t = a;
	return () => {
		t = (t + 0x6d2b79f5) | 0;
		let r = Math.imul(t ^ (t >>> 15), 1 | t);
		r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
		return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Lightweight cellular-automaton pixel matrix texture behind hovered project plates.
 * Runs Conway's Game of Life with soft cell decay trails only while active,
 * and stays static under prefers-reduced-motion.
 */
export function CellMatrix({ active, seed }: CellMatrixProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	useEffect(() => {
		if (!active) return;
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const rect = canvas.getBoundingClientRect();
		const width = Math.max(1, Math.round(rect.width));
		const height = Math.max(1, Math.round(rect.height));
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		const cellSize = 10;
		const cols = Math.ceil(width / cellSize);
		const rows = Math.ceil(height / cellSize);
		const total = cols * rows;

		const rand = mulberry32(hashSeed(seed));
		let grid = new Uint8Array(total);
		let next = new Uint8Array(total);
		const age = new Float32Array(total);

		for (let i = 0; i < total; i++) {
			const alive = rand() < 0.19 ? 1 : 0;
			grid[i] = alive;
			age[i] = alive ? 0.6 + rand() * 0.4 : 0;
		}

		const draw = () => {
			const isBlack = document.documentElement.dataset.theme === "black";
			ctx.clearRect(0, 0, width, height);

			const cx = width * 0.5;
			const cy = height * 0.5;
			const rx = width * 0.33;
			const ry = height * 0.36;

			// Living + decaying pixel cells orbiting the perimeter (clear halo around center CAD part)
			for (let y = 0; y < rows; y++) {
				const rowOffset = y * cols;
				const py = (y + 0.5) * cellSize;
				const dy = (py - cy) / ry;
				for (let x = 0; x < cols; x++) {
					const px = (x + 0.5) * cellSize;
					const dx = (px - cx) / rx;
					const dist = Math.hypot(dx, dy);

					// Keep center crystal-clear around the CAD object; let cells live in the perimeter band
					const innerMask = Math.max(0, Math.min(1, (dist - 0.85) / 0.45));
					if (innerMask <= 0.02) continue;

					// Faint cell outline only in the perimeter zone
					ctx.strokeStyle = isBlack
						? `rgba(255, 255, 255, ${(innerMask * 0.055).toFixed(3)})`
						: `rgba(255, 255, 255, ${(innerMask * 0.085).toFixed(3)})`;
					ctx.lineWidth = 1;
					ctx.strokeRect(
						x * cellSize + 0.5,
						y * cellSize + 0.5,
						cellSize,
						cellSize,
					);

					const v = age[rowOffset + x] * innerMask;
					if (v < 0.04) continue;
					ctx.fillStyle = isBlack
						? `rgba(255, 255, 255, ${(v * 0.34).toFixed(3)})`
						: `rgba(255, 255, 255, ${(v * 0.28).toFixed(3)})`;
					ctx.fillRect(
						x * cellSize + 1,
						y * cellSize + 1,
						cellSize - 1,
						cellSize - 1,
					);
				}
			}
		};

		const step = () => {
			let aliveCount = 0;
			for (let y = 0; y < rows; y++) {
				const ym = ((y - 1 + rows) % rows) * cols;
				const y0 = y * cols;
				const yp = ((y + 1) % rows) * cols;
				for (let x = 0; x < cols; x++) {
					const xm = (x - 1 + cols) % cols;
					const xp = (x + 1) % cols;
					const n =
						grid[ym + xm] +
						grid[ym + x] +
						grid[ym + xp] +
						grid[y0 + xm] +
						grid[y0 + xp] +
						grid[yp + xm] +
						grid[yp + x] +
						grid[yp + xp];
					const idx = y0 + x;
					const cur = grid[idx];
					const nxt = cur ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
					next[idx] = nxt;
					aliveCount += nxt;
					if (nxt) {
						age[idx] = cur ? Math.min(1, age[idx] + 0.15) : 1;
					} else {
						age[idx] *= 0.62;
					}
				}
			}
			const tmp = grid;
			grid = next;
			next = tmp;

			// Gently re-seed a glider cluster if the board settles
			if (aliveCount < Math.max(8, total * 0.03)) {
				const rx = Math.floor(rand() * cols);
				const ry = Math.floor(rand() * rows);
				const glider = [
					[0, 1],
					[1, 2],
					[2, 0],
					[2, 1],
					[2, 2],
				];
				for (const [dx, dy] of glider) {
					const idx = ((ry + dy) % rows) * cols + ((rx + dx) % cols);
					grid[idx] = 1;
					age[idx] = 1;
				}
			}
		};

		draw();

		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		if (reduced) return;

		const timer = window.setInterval(() => {
			step();
			draw();
		}, 115);

		return () => {
			window.clearInterval(timer);
		};
	}, [active, seed]);

	return (
		<canvas
			ref={canvasRef}
			className={[
				"pointer-events-none absolute inset-0 w-full h-full transition-opacity duration-150 motion-reduce:transition-none",
				active ? "opacity-100" : "opacity-0",
			].join(" ")}
		/>
	);
}
