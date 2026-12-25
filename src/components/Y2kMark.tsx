export type Y2kArchetype =
	| "orbital"
	| "starburst"
	| "rotary"
	| "kinetic"
	| "wireglobe"
	| "triskelion"
	| "procedural";

interface Y2kMarkProps {
	seed: string;
	archetype?: Y2kArchetype;
	className?: string;
}

const NAMED_ARCHETYPES: Exclude<Y2kArchetype, "procedural">[] = [
	"rotary",
	"kinetic",
	"orbital",
	"starburst",
	"wireglobe",
	"triskelion",
];

/**
 * 5×5 perforated dot-matrix patterns (1 = lit/drilled hole).
 * Inspired by Braun / Nothing / CNC-drilled aluminum faceplate legends.
 */
const PATTERNS: Record<
	Exclude<Y2kArchetype, "procedural">,
	readonly string[]
> = {
	// OpenDose — radial dosing ring + center hub
	rotary: ["01110", "10001", "10101", "10001", "01110"],
	// Jumping Robot — upward kinetic thrust chevron
	kinetic: ["00100", "01010", "10101", "00100", "01110"],
	// Ear Cuff — open continuous C-loop + acoustic dot
	orbital: ["01110", "10000", "10010", "10000", "01110"],
	// Agent Harness — stepped parallel execution bus bars
	starburst: ["11100", "00000", "01111", "00000", "11110"],
	// Wireglobe — orthogonal cross-axis matrix
	wireglobe: ["00100", "01110", "11011", "01110", "00100"],
	// Triskelion — balanced 3-point hardware datum
	triskelion: ["00100", "01010", "00000", "10001", "11011"],
};

function hashSeed(input: string): number {
	let h = 2166136261;
	for (let i = 0; i < input.length; i++) {
		h ^= input.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

// 4-way symmetric 5×5 patterns that read as letters/digits (H, I, O/0, X, 8)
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

export function generateProceduralGrid(seed: string): string[] {
	// Strictly 4-way bilateral symmetry (D2) with explicit alphanumeric blocklist:
	// - Excludes chiral 90° rotational symmetry (C4) -> swastikas impossible
	// - Excludes single-axis mirrors -> A/C/E/M/T/U/V/W/Y/3 etc. impossible
	// - Rejects 4-way symmetric letter/digit silhouettes (H, I, O/0, X, 8)
	for (let attempt = 0; attempt < 32; attempt++) {
		let state =
			hashSeed(attempt === 0 ? seed || "tc" : `${seed}#${attempt}`) ||
			0x9e3779b9;
		const nextBit = () => {
			state ^= state << 13;
			state ^= state >>> 17;
			state ^= state << 5;
			return (state >>> 0) & 1;
		};

		const grid: number[][] = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
		for (let y = 0; y < 3; y++) {
			for (let x = 0; x < 3; x++) {
				const v = nextBit();
				grid[y][x] = v;
				grid[y][4 - x] = v;
				grid[4 - y][x] = v;
				grid[4 - y][4 - x] = v;
			}
		}

		const count = grid.flat().reduce((a, b) => a + b, 0);
		if (count < 7 || count > 16) continue;

		const flat = grid.flat().join("");
		if (BLOCKED_ALPHANUMERIC.has(flat)) continue;

		// Reject pure H/I/X-like strokes (empty middle row or pure 1-column/1-row bar)
		const usedRows = grid.filter((r) => r.some((v) => v === 1)).length;
		const usedCols = [0, 1, 2, 3, 4].filter((c) =>
			grid.some((r) => r[c] === 1),
		).length;
		if (usedRows < 4 || usedCols < 4) continue;

		// Reject hollow-O / 8-like vertical outer walls with empty inner columns
		const outerColsFull = grid.every((r) => r[0] === 1 && r[4] === 1);
		const innerColsEmpty = grid.every((r) => r[1] === 0 && r[3] === 0);
		if (outerColsFull && innerColsEmpty) continue;

		return grid.map((row) => row.join(""));
	}

	// Deterministic safe fallback (balanced radial cross-matrix)
	return ["00100", "01010", "10101", "01010", "00100"];
}

/**
 * 5×5 Perforated Dot-Matrix hardware mark.
 * Crisp circular perforations on a rigid 5×5 grid — zero thin Lucide strokes,
 * zero chunky 8-bit square pixels.
 */
export function Y2kMark({ seed, archetype, className }: Y2kMarkProps) {
	const hash = hashSeed(seed);
	const grid =
		archetype === "procedural"
			? generateProceduralGrid(seed)
			: PATTERNS[archetype ?? NAMED_ARCHETYPES[hash % NAMED_ARCHETYPES.length]];

	const dots: Array<{ cx: number; cy: number }> = [];
	for (let y = 0; y < grid.length; y++) {
		const row = grid[y];
		for (let x = 0; x < row.length; x++) {
			if (row[x] === "1") {
				dots.push({ cx: 2 + x * 3, cy: 2 + y * 3 });
			}
		}
	}

	return (
		<svg
			viewBox="0 0 16 16"
			fill="currentColor"
			className={className}
			aria-hidden="true"
		>
			{dots.map((dot) => (
				<circle
					key={`d-${dot.cx}-${dot.cy}`}
					cx={dot.cx}
					cy={dot.cy}
					r={1.05}
				/>
			))}
		</svg>
	);
}
