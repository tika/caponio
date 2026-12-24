import { Link, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChromeAutonomy } from "@/components/ChromeAutonomy";
import { InteractivePlate } from "@/components/InteractivePlate";
import { NowPlaying } from "@/components/NowPlaying";
import { Y2kMark } from "@/components/Y2kMark";
import type { Project, ProjectCategory } from "@/data/projects";
import { playTick } from "@/lib/audio";

interface InstrumentLayoutProps {
	projects: Project[];
	allProjects: Project[];
	defaultExpanded?: boolean;
}

type FilterTab = "all" | ProjectCategory;

const TABS: Array<{ id: FilterTab; label: string }> = [
	{ id: "all", label: "All" },
	{ id: "hardware", label: "Hardware" },
	{ id: "software", label: "Software" },
];

/**
 * Single-Screen Asymmetric Blueprint Instrument (#002FFF)
 * Left column anchors Redaction 35 wordmark (top-left) and 5×5 dot-matrix
 * project selector (bottom-left); right bay floats the active Y2K halftoned
 * hardware object OR expands in-place into a searchable specimen grid when
 * "Show more" is toggled.
 */
export function InstrumentLayout({
	projects,
	allProjects,
	defaultExpanded = false,
}: InstrumentLayoutProps) {
	const navigate = useNavigate();
	const [activeIndex, setActiveIndex] = useState(0);
	const [rdHovered, setRdHovered] = useState(false);
	const [tab, setTab] = useState<FilterTab>("all");
	const [query, setQuery] = useState("");
	const wheelLockRef = useRef(0);
	const filterInputRef = useRef<HTMLInputElement | null>(null);
	const expanded = defaultExpanded;

	const setExpanded = useCallback(
		(next: boolean) => {
			void navigate({ to: next ? "/projects" : "/" });
		},
		[navigate],
	);
	const current = projects[activeIndex];

	const step = useCallback(
		(delta: number) => {
			setActiveIndex((i) => (i + delta + projects.length) % projects.length);
		},
		[projects.length],
	);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement | null;
			const typing =
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.isContentEditable);

			if (expanded) {
				if (e.key === "Escape") {
					e.preventDefault();
					setExpanded(false);
					setQuery("");
					return;
				}
				if (
					!typing &&
					!e.metaKey &&
					!e.ctrlKey &&
					!e.altKey &&
					(e.key === "p" || e.key === "P")
				) {
					e.preventDefault();
					playTick();
					setExpanded(false);
					setQuery("");
				}
				return;
			}

			if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

			if (e.key === "p" || e.key === "P" || e.key === "/") {
				e.preventDefault();
				playTick();
				setExpanded(true);
				return;
			}

			if (e.key === "ArrowDown" || e.key === "ArrowRight") {
				e.preventDefault();
				step(1);
			} else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
				e.preventDefault();
				step(-1);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [expanded, step, setExpanded]);

	useEffect(() => {
		if (expanded) {
			window.requestAnimationFrame(() => {
				filterInputRef.current?.focus();
			});
		}
	}, [expanded]);

	const handleWheel = (e: React.WheelEvent) => {
		if (expanded) return;
		const now = Date.now();
		if (now - wheelLockRef.current < 300) return;
		const delta =
			Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
		if (Math.abs(delta) > 22) {
			wheelLockRef.current = now;
			step(delta > 0 ? 1 : -1);
		}
	};

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return allProjects.filter((project) => {
			if (tab !== "all" && project.category !== tab) return false;
			if (!q) return true;
			return (
				project.title.toLowerCase().includes(q) ||
				project.year.toLowerCase().includes(q) ||
				project.summary.toLowerCase().includes(q)
			);
		});
	}, [allProjects, tab, query]);

	return (
		<div
			onWheel={handleWheel}
			className="relative min-h-dvh lg:h-dvh w-full lg:overflow-hidden grid grid-cols-1 lg:grid-cols-[minmax(280px,36%)_minmax(0,1fr)] gap-8 lg:gap-0 px-5 py-8 sm:p-10 lg:p-12 text-white"
		>
			{/* Left anchor column: centered & symmetric on mobile, asymmetric bottom-left on desktop */}
			<div className="flex flex-col justify-between gap-7 lg:gap-0 lg:min-h-0 lg:pr-8 w-full max-w-lg mx-auto lg:max-w-none lg:mx-0">
				<header className="flex flex-col items-center lg:items-start text-center lg:text-left gap-4">
					<h1 className="font-display font-display-mobile-center text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[0.94] [text-wrap:balance]">
						<span className="inline lg:block">Tika</span>{" "}
						<span className="inline lg:block">Capon</span>
					</h1>

					<Link
						to="/robotics-and-design"
						onMouseEnter={() => setRdHovered(true)}
						onMouseLeave={() => setRdHovered(false)}
						onFocus={() => setRdHovered(true)}
						onBlur={() => setRdHovered(false)}
						className="inline-flex items-center gap-0.5 lg:-ml-2.5 -my-1 text-xs sm:text-sm text-white/85 hover:text-white transition-colors duration-150 w-fit group"
					>
						<ChromeAutonomy width={52} height={36} excited={rdHovered} />
						<span className="group-hover:underline underline-offset-4">
							Robotics &amp; Design
						</span>
					</Link>

					<nav
						aria-label="Primary"
						className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs text-white/75 pt-0.5"
					>
						<Link
							to="/about"
							className="hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							About
						</Link>
						<a
							href="https://x.com/iocapon"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							X
						</a>
						<a
							href="https://github.com/tika"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							GitHub
						</a>
						<a
							href="mailto:tika@capon.io"
							className="hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							Email
						</a>
					</nav>
				</header>

				<div className="flex flex-col gap-2">
					<ul
						aria-hidden={expanded}
						className={[
							"flex flex-col gap-1.5 lg:gap-1 w-full transition-opacity duration-150",
							expanded
								? "opacity-30 pointer-events-none select-none"
								: "opacity-100",
						].join(" ")}
					>
						{projects.map((project, index) => {
							const isActive = !expanded && index === activeIndex;
							return (
								<li key={project.slug}>
									<Link
										to="/projects/$slug"
										params={{ slug: project.slug }}
										tabIndex={expanded ? -1 : undefined}
										onMouseEnter={() => {
											if (!expanded && activeIndex !== index) {
												setActiveIndex(index);
												playTick();
											}
										}}
										onFocus={() => {
											if (!expanded) setActiveIndex(index);
										}}
										className={[
											"py-2.5 px-3 lg:py-1 lg:px-2.5 lg:-mx-2.5 flex items-center gap-3 text-sm transition-colors duration-150 w-full lg:w-fit",
											isActive
												? "silver-plate"
												: "bg-white/[0.06] lg:bg-transparent text-white/80 lg:text-white/65 hover:text-white",
										].join(" ")}
									>
										<Y2kMark
											seed={project.mark.seed}
											archetype={project.mark.archetype}
											className="w-3.5 h-3.5 shrink-0"
										/>
										<span className="font-medium">{project.title}</span>
										<span className="ml-auto lg:ml-0 text-xs opacity-65 tabular-nums">
											{project.year}
										</span>
									</Link>
								</li>
							);
						})}
					</ul>

					<button
						type="button"
						onClick={() => setExpanded(!expanded)}
						aria-expanded={expanded}
						className={[
							"inline-flex items-center gap-2 text-xs active:scale-[0.96] transition-[transform,color] duration-150 self-center lg:self-start pt-1 cursor-pointer",
							expanded ? "text-white" : "text-white/60 hover:text-white",
						].join(" ")}
					>
						<span>{expanded ? "Show less" : "Show more"}</span>
						<kbd className="hidden lg:inline-block border border-white/25 px-1 text-[10px] leading-[1.35] text-white/50">
							{expanded ? "Esc" : "P"}
						</kbd>
					</button>

					<div className="hidden lg:contents">
						<NowPlaying />
					</div>
				</div>
			</div>

			{/* Right bay: single interactive CAD plate OR in-place borderless blueprint specimen grid */}
			{expanded ? (
				<section
					aria-label="All projects"
					className="relative flex flex-col lg:min-h-0 lg:overflow-hidden min-w-0"
				>
					<div className="sheet-chunk shrink-0 flex flex-col gap-4 pb-5">
						<div className="flex flex-wrap items-center justify-between gap-4 text-xs">
							<div
								role="tablist"
								aria-label="Filter by category"
								className="inline-flex items-center gap-4"
							>
								{TABS.map((item) => {
									const active = tab === item.id;
									return (
										<button
											key={item.id}
											type="button"
											role="tab"
											aria-selected={active}
											onClick={() => setTab(item.id)}
											className={[
												"px-2 py-0.5 active:scale-[0.96] transition-[transform,color] duration-150 cursor-pointer",
												active
													? "silver-plate font-medium"
													: "text-white/65 hover:text-white",
											].join(" ")}
										>
											{item.label}
										</button>
									);
								})}
								<span className="text-white/45 tabular-nums">
									{filtered.length}
								</span>
							</div>

							<div className="flex items-center gap-3">
								<div className="inline-flex items-center gap-2 border-b border-white/25 focus-within:border-white pb-1 transition-colors duration-150">
									<Search className="w-3.5 h-3.5 text-white/55 shrink-0 translate-y-[0.5px]" />
									<input
										ref={filterInputRef}
										type="text"
										value={query}
										onChange={(e) => setQuery(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === "Escape") {
												if (query) {
													e.stopPropagation();
													setQuery("");
												} else {
													setExpanded(false);
												}
											}
										}}
										placeholder="Filter"
										aria-label="Filter projects"
										className="w-28 sm:w-36 bg-transparent text-xs text-white placeholder:text-white/45 outline-none"
									/>
									{query && (
										<button
											type="button"
											onClick={() => {
												setQuery("");
												filterInputRef.current?.focus();
											}}
											aria-label="Clear filter"
											className="relative text-white/60 hover:text-white active:scale-[0.96] transition-[transform,color] duration-150 cursor-pointer before:content-[''] before:absolute before:-inset-2.5"
										>
											<X className="w-3.5 h-3.5" />
										</button>
									)}
								</div>

								<button
									type="button"
									onClick={() => setExpanded(false)}
									aria-label="Close all projects"
									className="relative inline-flex items-center justify-center w-7 h-7 text-white/65 hover:text-white active:scale-[0.96] transition-[transform,color] duration-150 cursor-pointer before:content-[''] before:absolute before:-inset-2"
								>
									<X className="w-3.5 h-3.5" />
								</button>
							</div>
						</div>

						<div className="cad-hatch" aria-hidden="true" />
					</div>

					<div className="bay-scroll flex-1 lg:min-h-0 lg:overflow-y-auto overscroll-none">
						{filtered.length === 0 ? (
							<p className="mt-6 text-xs text-white/60 [text-wrap:pretty]">
								No projects match &ldquo;{query}&rdquo;.
							</p>
						) : (
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10 pb-8 pt-2">
								{filtered.map((project, index) => (
									<Link
										key={project.slug}
										to="/projects/$slug"
										params={{ slug: project.slug }}
										onMouseEnter={() => playTick()}
										style={{ animationDelay: `${45 + index * 35}ms` }}
										className="sheet-chunk project-specimen flex flex-col gap-2 outline-none group"
									>
										<div className="project-specimen-plate aspect-[16/10] w-full flex items-center justify-center p-4 overflow-hidden">
											<svg
												viewBox="0 0 160 100"
												preserveAspectRatio="none"
												aria-hidden="true"
												className="project-specimen-trace"
											>
												{/* Top horizontal dimension line + witness ticks */}
												<path
													d="M 18,6 L 142,6"
													className="cad-line"
													vectorEffect="non-scaling-stroke"
													pathLength={1}
												/>
												<path
													d="M 18,3 L 18,12 M 142,3 L 142,12"
													className="cad-tick"
													vectorEffect="non-scaling-stroke"
												/>
												{/* Right vertical dimension line + witness ticks */}
												<path
													d="M 154,16 L 154,84"
													className="cad-line"
													vectorEffect="non-scaling-stroke"
													pathLength={1}
												/>
												<path
													d="M 148,16 L 157,16 M 148,84 L 157,84"
													className="cad-tick"
													vectorEffect="non-scaling-stroke"
												/>
												{/* Orthographic centerline datum ticks */}
												<path
													d="M 80,0 L 80,10 M 80,90 L 80,100 M 0,50 L 10,50 M 150,50 L 160,50"
													className="cad-axis"
													vectorEffect="non-scaling-stroke"
													pathLength={1}
												/>
												{/* Subtle corner registration crosshairs */}
												<path
													d="M 6,16 L 12,16 M 9,13 L 9,19 M 6,84 L 12,84 M 9,81 L 9,87"
													className="cad-tick"
													vectorEffect="non-scaling-stroke"
												/>
											</svg>
											<img
												src={project.coverImage}
												alt={project.title}
												width={1200}
												height={750}
												className="relative z-10 w-full h-full object-contain block"
												draggable={false}
											/>
										</div>

										<div className="flex items-center gap-2.5 border-t border-white/15 px-2 py-1.5 text-xs text-white/85 group-hover:bg-white group-hover:text-[var(--ground)] group-hover:border-white group-focus-visible:bg-white group-focus-visible:text-[var(--ground)] transition-colors duration-150">
											<Y2kMark
												seed={project.mark.seed}
												archetype={project.mark.archetype}
												className="w-3.5 h-3.5 shrink-0"
											/>
											<span className="font-medium truncate">
												{project.title}
											</span>
											<span className="ml-auto text-[11px] opacity-65 tabular-nums shrink-0">
												{project.year}
											</span>
										</div>
									</Link>
								))}
							</div>
						)}
					</div>
				</section>
			) : (
				<div className="relative flex flex-col items-center lg:items-stretch justify-between gap-4 lg:gap-0 lg:min-h-0 min-w-0">
					<div className="relative w-full flex-1 flex items-center justify-center">
						<div
							key={current.slug}
							className="w-full max-w-[440px] lg:max-w-[780px] plate-enter"
						>
							<InteractivePlate
								slug={current.slug}
								src={current.coverImage}
								alt={current.title}
							/>
						</div>
					</div>

					<div className="flex flex-col items-center lg:items-end justify-end pt-1 lg:pt-4">
						<p className="text-xs leading-[1.65] text-white/85 max-w-sm text-center lg:text-end [text-wrap:pretty]">
							{current.summary}
						</p>
					</div>

					<div className="pt-3 lg:hidden flex justify-center">
						<NowPlaying />
					</div>
				</div>
			)}
		</div>
	);
}
