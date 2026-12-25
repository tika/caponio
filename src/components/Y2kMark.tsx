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

function generateProceduralGrid(seed: string): string[] {
	let state = hashSeed(seed || "tc") || 0x9e3779b9;
	const nextBit = () => {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		return (state >>> 0) & 1;
	};

	const grid: number[][] = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
	// Use strictly reflectional symmetries (D2 bilateral, vertical mirror, or
	// horizontal mirror). Pure chiral 90° rotational symmetry (C4) is excluded so
	// swastika / pinwheel shapes (and their negative-space inversions) are
	// mathematically impossible to generate.
	const symmetry = hashSeed(`${seed}:sym`) % 3;

	if (symmetry === 0) {
		// 4-way bilateral symmetry (9 independent cells in top-left 3×3)
		for (let y = 0; y < 3; y++) {
			for (let x = 0; x < 3; x++) {
				const v = nextBit();
				grid[y][x] = v;
				grid[y][4 - x] = v;
				grid[4 - y][x] = v;
				grid[4 - y][4 - x] = v;
			}
		}
	} else if (symmetry === 1) {
		// Vertical-axis mirror symmetry (15 independent cells)
		for (let y = 0; y < 5; y++) {
			for (let x = 0; x < 3; x++) {
				const v = nextBit();
				grid[y][x] = v;
				grid[y][4 - x] = v;
			}
		}
	} else {
		// Horizontal-axis mirror symmetry (15 independent cells)
		for (let y = 0; y < 3; y++) {
			for (let x = 0; x < 5; x++) {
				const v = nextBit();
				grid[y][x] = v;
				grid[4 - y][x] = v;
			}
		}
	}

	// Ensure readable CNC perforation density (avoid empty or over-filled blocks)
	let count = grid.flat().reduce((a, b) => a + b, 0);
	if (count < 6) {
		grid[0][2] = 1;
		grid[4][2] = 1;
		grid[2][0] = 1;
		grid[2][4] = 1;
		grid[2][2] = 1;
	} else if (count > 17) {
		grid[1][1] = 0;
		grid[1][3] = 0;
		grid[3][1] = 0;
		grid[3][3] = 0;
		count = grid.flat().reduce((a, b) => a + b, 0);
		if (count > 17) grid[2][2] = 0;
	}

	return grid.map((row) => row.join(""));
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
