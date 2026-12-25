import { useCallback, useEffect, useRef, useState } from "react";
import { Y2kMark } from "@/components/Y2kMark";
import { PROJECTS, type Project } from "@/data/projects";
import { playClick, playTick } from "@/lib/audio";

const GRID = 15;
const TICK_MS = 115;
const BEST_KEY = "capon-snake-best";

interface Cell {
	x: number;
	y: number;
}

interface Segment extends Cell {
	project: Project | null;
}

type Dir = "up" | "down" | "left" | "right";

const OPPOSITE: Record<Dir, Dir> = {
	up: "down",
	down: "up",
	left: "right",
	right: "left",
};

const DELTA: Record<Dir, Cell> = {
	up: { x: 0, y: -1 },
	down: { x: 0, y: 1 },
	left: { x: -1, y: 0 },
	right: { x: 1, y: 0 },
};

function spawnFood(occupied: Segment[]): Cell {
	const used = new Set(occupied.map((s) => `${s.x},${s.y}`));
	const free: Cell[] = [];
	for (let y = 0; y < GRID; y++) {
		for (let x = 0; x < GRID; x++) {
			if (!used.has(`${x},${y}`)) free.push({ x, y });
		}
	}
	if (free.length === 0) return { x: 0, y: 0 };
	return free[Math.floor(Math.random() * free.length)];
}

function readBest(): number {
	try {
		const raw = window.localStorage.getItem(BEST_KEY);
		const n = raw ? Number.parseInt(raw, 10) : 0;
		return Number.isFinite(n) ? n : 0;
	} catch {
		return 0;
	}
}

function createInitialSnake(): Segment[] {
	return [{ x: Math.floor(GRID / 2), y: Math.floor(GRID / 2), project: null }];
}

interface ProjectSnakeProps {
	onClose: () => void;
}

export default function ProjectSnake({ onClose }: ProjectSnakeProps) {
	const [snake, setSnake] = useState<Segment[]>(createInitialSnake);
	const [foodIndex, setFoodIndex] = useState(0);
	const [food, setFood] = useState<Cell>(() => spawnFood(createInitialSnake()));
	const [score, setScore] = useState(0);
	const [best, setBest] = useState<number>(readBest);
	const [status, setStatus] = useState<"ready" | "playing" | "over">("ready");

	const dirRef = useRef<Dir>("right");
	const queueRef = useRef<Dir[]>([]);
	const snakeRef = useRef(snake);
	const foodRef = useRef(food);
	const foodIndexRef = useRef(foodIndex);
	const scoreRef = useRef(score);
	const statusRef = useRef(status);
	const dialogRef = useRef<HTMLDivElement | null>(null);
	const prevFocusRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		prevFocusRef.current = document.activeElement as HTMLElement | null;
		dialogRef.current?.focus();
		return () => {
			prevFocusRef.current?.focus();
		};
	}, []);

	snakeRef.current = snake;
	foodRef.current = food;
	foodIndexRef.current = foodIndex;
	scoreRef.current = score;
	statusRef.current = status;

	const restart = useCallback(() => {
		const fresh = createInitialSnake();
		dirRef.current = "right";
		queueRef.current = [];
		setSnake(fresh);
		setFood(spawnFood(fresh));
		setFoodIndex(0);
		setScore(0);
		setStatus("ready");
		playClick();
	}, []);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				e.stopPropagation();
				onClose();
				return;
			}

			if (
				e.key === "r" ||
				e.key === "R" ||
				(statusRef.current === "over" && (e.key === " " || e.key === "Enter"))
			) {
				e.preventDefault();
				e.stopPropagation();
				restart();
				return;
			}

			let next: Dir | null = null;
			if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") next = "up";
			else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S")
				next = "down";
			else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
				next = "left";
			else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
				next = "right";

			if (!next) return;
			e.preventDefault();
			e.stopPropagation();

			if (statusRef.current === "over") return;
			if (statusRef.current === "ready") {
				dirRef.current = next;
				queueRef.current = [];
				setStatus("playing");
				return;
			}

			const lastPlanned =
				queueRef.current[queueRef.current.length - 1] ?? dirRef.current;
			if (
				next !== lastPlanned &&
				(snakeRef.current.length === 1 || OPPOSITE[lastPlanned] !== next) &&
				queueRef.current.length < 2
			) {
				queueRef.current.push(next);
			}
		};

		window.addEventListener("keydown", onKeyDown, true);
		return () => window.removeEventListener("keydown", onKeyDown, true);
	}, [onClose, restart]);

	useEffect(() => {
		if (status !== "playing") return;

		const id = window.setInterval(() => {
			if (queueRef.current.length > 0) {
				const popped = queueRef.current.shift();
				if (popped) dirRef.current = popped;
			}

			const cur = snakeRef.current;
			const d = DELTA[dirRef.current];
			const head = cur[0];
			const nx = head.x + d.x;
			const ny = head.y + d.y;

			const curFood = foodRef.current;
			const ate = nx === curFood.x && ny === curFood.y;

			// Wall collision
			if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
				setStatus("over");
				playClick();
				return;
			}

			// Self collision (ignore tail cell if not growing)
			const bodyToCheck = ate ? cur : cur.slice(0, -1);
			if (bodyToCheck.some((s) => s.x === nx && s.y === ny)) {
				setStatus("over");
				playClick();
				return;
			}

			const targetProject = PROJECTS[foodIndexRef.current % PROJECTS.length];
			const nextSnake: Segment[] = ate
				? [
						{ x: nx, y: ny, project: null },
						{ x: head.x, y: head.y, project: targetProject },
						...cur.slice(1),
					]
				: cur.map((seg, idx) =>
						idx === 0
							? { x: nx, y: ny, project: null }
							: { x: cur[idx - 1].x, y: cur[idx - 1].y, project: seg.project },
					);

			setSnake(nextSnake);

			if (ate) {
				playTick();
				const nextScore = scoreRef.current + 1;
				setScore(nextScore);
				setBest((prev) => {
					const updated = Math.max(prev, nextScore);
					try {
						window.localStorage.setItem(BEST_KEY, String(updated));
					} catch {
						// Ignore storage errors
					}
					return updated;
				});
				setFoodIndex((i) => i + 1);
				setFood(spawnFood(nextSnake));
			}
		}, TICK_MS);

		return () => window.clearInterval(id);
	}, [status]);

	const nextProject = PROJECTS[foodIndex % PROJECTS.length];

	return (
		<div
			ref={dialogRef}
			tabIndex={-1}
			role="dialog"
			aria-modal="true"
			aria-label="Project Snake"
			className="fixed inset-0 z-[100] blue-ground text-white flex flex-col items-center justify-center p-6 select-none focus:outline-none"
		>
			<div className="w-[min(80vmin,520px)] flex flex-col gap-3">
				<div className="flex items-baseline justify-between text-xs text-white/85">
					<span className="truncate pr-4">
						{status === "ready" ? "Collect projects" : nextProject.title}
					</span>
					<span className="tabular-nums shrink-0 text-white">
						{score}
						{best > 0 && <span className="text-white/75"> / {best}</span>}
					</span>
				</div>

				{/* Pure crisp square playfield */}
				<div className="relative w-full aspect-square border border-white/85 overflow-hidden">
					{/* Food: next project's Y2kMark */}
					<div
						className="absolute flex items-center justify-center p-[5px]"
						style={{
							left: `${(food.x / GRID) * 100}%`,
							top: `${(food.y / GRID) * 100}%`,
							width: `${100 / GRID}%`,
							height: `${100 / GRID}%`,
						}}
					>
						<Y2kMark
							seed={nextProject.mark.seed}
							archetype={nextProject.mark.archetype}
							className="w-full h-full text-white"
						/>
					</div>

					{/* Snake head + collected project tiles */}
					{snake.map((seg, i) => (
						<div
							key={`${seg.x}-${seg.y}`}
							className="absolute p-[1px]"
							style={{
								left: `${(seg.x / GRID) * 100}%`,
								top: `${(seg.y / GRID) * 100}%`,
								width: `${100 / GRID}%`,
								height: `${100 / GRID}%`,
							}}
						>
							<div
								className={[
									"w-full h-full flex items-center justify-center",
									i === 0
										? "bg-white"
										: "bg-white text-[var(--ground)] p-[4px]",
								].join(" ")}
							>
								{seg.project && (
									<Y2kMark
										seed={seg.project.mark.seed}
										archetype={seg.project.mark.archetype}
										className="w-full h-full"
									/>
								)}
							</div>
						</div>
					))}

					{status === "over" && (
						<div className="absolute inset-0 bg-[var(--ground)]/88 backdrop-blur-[2px] flex flex-col items-center justify-center gap-5 text-center p-6">
							<div className="flex flex-col items-center gap-1.5">
								<span className="text-[11px] text-white/80">Game over</span>
								<p
									className="font-display text-4xl font-bold tracking-[-0.03em] text-white leading-none tabular-nums whitespace-nowrap"
									style={{ transformOrigin: "center" }}
								>
									{score} {score === 1 ? "project" : "projects"}
								</p>
							</div>
							<button
								type="button"
								onClick={restart}
								className="bg-white text-[var(--ground)] px-5 py-2.5 text-xs font-medium cursor-pointer hover:bg-white/90 transition-colors duration-150"
							>
								Play again
							</button>
						</div>
					)}
				</div>

				<div className="flex items-center justify-between text-xs text-white/80">
					<span>
						{status === "ready" ? "Arrow keys to start" : "R to restart"}
					</span>
					<button
						type="button"
						onClick={onClose}
						className="min-h-8 px-1.5 hover:text-white transition-colors duration-150 cursor-pointer"
					>
						Esc
					</button>
				</div>
			</div>
		</div>
	);
}
