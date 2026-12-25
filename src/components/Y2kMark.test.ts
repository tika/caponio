import { describe, expect, it } from "vitest";
import { generateProceduralGrid } from "./Y2kMark";

const BLOCKED_ALPHANUMERIC = new Set([
	"1000110001111111000110001", // H
	"1111100100001000010011111", // I (serif)
	"0111000100001000010001110", // I (narrow)
	"0010000100001000010000100", // I / 1
	"0111010001100011000101110", // O / 0
	"1111110001100011000111111", // O / 0 (square)
	"0111010001011101000101110", // 8
	"1111110001111111000111111", // 8 (square)
	"1000101010001000101010001", // X
	"1000111011001001101110001", // X (bold)
]);

describe("Y2kMark procedural generator invariants", () => {
	it("produces deterministic, 4-way symmetric, non-alphanumeric 5×5 grids across 5,000 seeds", () => {
		const unique = new Set<string>();

		for (let i = 0; i < 5000; i++) {
			const seed = i === 0 ? "" : `TC-${i}-part`;
			const grid = generateProceduralGrid(seed);
			expect(grid).toHaveLength(5);

			const flat = grid.join("");
			expect(flat).toHaveLength(25);
			expect(BLOCKED_ALPHANUMERIC.has(flat)).toBe(false);

			// Strict 4-way bilateral symmetry (D2) — mathematically prevents chiral
			// 90° rotational swastika/pinwheel shapes and single-axis letters.
			for (let y = 0; y < 5; y++) {
				for (let x = 0; x < 5; x++) {
					expect(grid[y][x]).toBe(grid[y][4 - x]);
					expect(grid[y][x]).toBe(grid[4 - y][x]);
				}
			}

			// Balanced CNC dot density
			const ones = [...flat].filter((c) => c === "1").length;
			expect(ones).toBeGreaterThanOrEqual(7);
			expect(ones).toBeLessThanOrEqual(16);

			// Deterministic for the same seed
			expect(generateProceduralGrid(seed)).toEqual(grid);
			unique.add(flat);
		}

		// Should generate a wide variety of distinct geometric patterns
		expect(unique.size).toBeGreaterThan(100);
	});
});
