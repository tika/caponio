export type Y2kArchetype =
	"orbital" | "starburst" | "rotary" | "kinetic" | "wireglobe" | "triskelion";

interface Y2kMarkProps {
	seed: string;
	archetype?: Y2kArchetype;
	className?: string;
}

const ARCHETYPES: Y2kArchetype[] = [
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
const PATTERNS: Record<Y2kArchetype, readonly string[]> = {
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

/**
 * 5×5 Perforated Dot-Matrix hardware mark.
 * Crisp circular perforations on a rigid 5×5 grid — zero thin Lucide strokes,
 * zero chunky 8-bit square pixels.
 */
export function Y2kMark({ seed, archetype, className }: Y2kMarkProps) {
	const hash = hashSeed(seed);
	const resolved = archetype ?? ARCHETYPES[hash % ARCHETYPES.length];
	const grid = PATTERNS[resolved];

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
