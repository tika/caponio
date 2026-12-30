import {
	Link,
	type RouterHistory,
	useLocation,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChromeAutonomy } from "@/components/ChromeAutonomy";
import { PlateSprite, ProgressiveCadPlate } from "@/components/PlateSprite";
import { Y2kMark } from "@/components/Y2kMark";
import type { Project, ProjectCategory } from "@/data/projects";
import { playTick, playVaultOpen } from "@/lib/audio";
import { preloadProjectMedia } from "@/lib/preloadMedia";

declare module "@tanstack/react-router" {
	interface HistoryState {
		focusProjectFilter?: boolean;
	}
}

interface InstrumentLayoutProps {
	projects: Project[];
	allProjects: Project[];
	defaultExpanded?: boolean;
}

type FilterTab = "all" | ProjectCategory;

const TABS: Array<{ id: FilterTab; label: string }> = [
	{ id: "all", label: "All" },
	{ id: "software", label: "Software" },
	{ id: "hardware", label: "Hardware" },
];

// These routes remount the stage. Scope its selection to this router's history
// without navigating on every hover or sharing it across server requests.
const selectedByHistory = new WeakMap<RouterHistory, string>();

function dominantHardwareSlug(grid: HTMLDivElement, projects: Project[]) {
	const viewport = window.innerHeight;
	// Aim just above center so the upper card wins a near tie.
	const target = viewport * 0.48;
	let closest = Number.POSITIVE_INFINITY;
	let slug: string | null = null;

	for (const [index, project] of projects.entries()) {
		if (project.category !== "hardware") continue;
		const card = grid.children[index];
		const { top, bottom, height } = card.getBoundingClientRect();
		const visible = Math.min(bottom, viewport) - Math.max(top, 0);
		// Large cards need 40% of the screen. Smaller ones need at least
		// 24% of the screen and three quarters of the card in view.
		if (
			visible < viewport * 0.24 ||
			(visible < viewport * 0.4 && visible < height * 0.75)
		)
			continue;

		const distance = Math.abs(top + height / 2 - target);
		if (distance < closest) {
			closest = distance;
			slug = project.slug;
		}
	}
	return slug;
}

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
	defaultExpanded: expanded = false,
}: InstrumentLayoutProps) {
	const navigate = useNavigate();
	const router = useRouter();
	const focusFilter = useLocation({
		select: (location) => location.state.focusProjectFilter,
	});
	const [activeSlug, setActiveSlug] = useState(() =>
		selectedByHistory.get(router.history),
	);
	const current = projects.find((p) => p.slug === activeSlug) ?? projects[0];
	const [desktop, setDesktop] = useState(false);
	const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
	const [mobileActiveSlug, setMobileActiveSlug] = useState<string | null>(null);
	const [tab, setTab] = useState<FilterTab>("all");
	const [query, setQuery] = useState("");
	const wheelLockRef = useRef(0);
	const filterInputRef = useRef<HTMLInputElement | null>(null);
	const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
	const selectorRef = useRef<HTMLDivElement>(null);
	const gridRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const selector = selectorRef.current;
		if (!selector) return;
		const observer = new ResizeObserver(([entry]) => {
			setDesktop(entry.contentRect.width > 0);
		});
		observer.observe(selector);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (!desktop || expanded) return;
		selectedByHistory.set(router.history, current.slug);
		preloadProjectMedia(current);
	}, [current, desktop, expanded, router.history]);

	// The destination owns the input; the originating layout unmounts.
	useEffect(() => {
		if (expanded && focusFilter) filterInputRef.current?.focus();
	}, [expanded, focusFilter]);

	const toggleProjects = useCallback(
		(focusProjectFilter = false) => {
			if (!expanded) playVaultOpen();
			void navigate({
				to: expanded ? "/" : "/projects",
				state: { focusProjectFilter },
			});
		},
		[expanded, navigate],
	);

	const preloadProject = (project: Project) => {
		preloadProjectMedia(project);
		void router.preloadRoute({
			to: "/projects/$slug",
			params: { slug: project.slug },
		});
	};

	const step = useCallback(
		(delta: number) => {
			setActiveSlug((slug) => {
				const index = projects.findIndex((p) => p.slug === slug);
				const next =
					(Math.max(0, index) + delta + projects.length) % projects.length;
				return projects[next].slug;
			});
		},
		[projects],
	);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
			if (desktop && expanded && e.key === "Escape") {
				e.preventDefault();
				toggleProjects();
				return;
			}

			const target = e.target as HTMLElement | null;
			if (
				target?.tagName === "INPUT" ||
				target?.tagName === "TEXTAREA" ||
				target?.isContentEditable
			)
				return;

			if (e.key === "/") {
				e.preventDefault();
				if (!desktop || expanded) {
					filterInputRef.current?.focus();
				} else {
					playTick();
					toggleProjects(true);
				}
				return;
			}

			if (!desktop) return;
			if (e.key === "p" || e.key === "P") {
				e.preventDefault();
				playTick();
				toggleProjects();
				return;
			}

			if (expanded) return;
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
	}, [desktop, expanded, step, toggleProjects]);

	const handleWheel = (e: React.WheelEvent) => {
		if (!desktop || expanded) return;
		// Ignore tiny trackpad deltas and the momentum tail of a swipe.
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
				project.date.toLowerCase().includes(q) ||
				project.summary.toLowerCase().includes(q) ||
				project.notes.some(
					(note) =>
						note.heading.toLowerCase().includes(q) ||
						note.body.toLowerCase().includes(q),
				)
			);
		});
	}, [allProjects, tab, query]);

	const handleTabKeyDown = (
		e: React.KeyboardEvent<HTMLButtonElement>,
		index: number,
	) => {
		let nextIndex = index;
		if (e.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
		else if (e.key === "ArrowLeft")
			nextIndex = (index - 1 + TABS.length) % TABS.length;
		else if (e.key === "Home") nextIndex = 0;
		else if (e.key === "End") nextIndex = TABS.length - 1;
		else return;

		e.preventDefault();
		setTab(TABS[nextIndex].id);
		tabRefs.current[nextIndex]?.focus();
	};

	// A single-column card spans the rendered grid. Two-column grids rotate
	// only on hover or focus, even when filtering leaves just one result.
	useEffect(() => {
		const grid = gridRef.current;
		if (desktop || !grid) {
			setMobileActiveSlug(null);
			return;
		}
		const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
		let raf = 0;
		const updateDominantCard = () => {
			raf = 0;
			const width = grid.clientWidth;
			const singleColumn =
				width > 0 && grid.firstElementChild?.clientWidth === width;
			setMobileActiveSlug(
				!mqReduced.matches && singleColumn
					? dominantHardwareSlug(grid, filtered)
					: null,
			);
		};

		const schedule = () => {
			if (!raf) raf = window.requestAnimationFrame(updateDominantCard);
		};

		updateDominantCard();
		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", schedule, { passive: true });
		mqReduced.addEventListener("change", schedule);
		return () => {
			if (raf) window.cancelAnimationFrame(raf);
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", schedule);
			mqReduced.removeEventListener("change", schedule);
		};
	}, [desktop, filtered]);

	const renderSpecimenGrid = () => (
		<section
			aria-label="All projects"
			className="relative flex flex-col lg:min-h-0 min-w-0"
		>
			<div className="shrink-0 flex flex-col gap-4 pb-5">
				<div className="flex flex-wrap items-center justify-between gap-4 text-xs">
					<div
						role="tablist"
						aria-label="Filter by category"
						className="inline-flex items-center gap-2 sm:gap-3"
					>
						{TABS.map((item, idx) => {
							const active = tab === item.id;
							return (
								<button
									key={item.id}
									ref={(el) => {
										tabRefs.current[idx] = el;
									}}
									type="button"
									role="tab"
									aria-selected={active}
									tabIndex={active ? 0 : -1}
									onClick={() => setTab(item.id)}
									onKeyDown={(e) => handleTabKeyDown(e, idx)}
									className={[
										"min-w-11 min-h-11 sm:min-w-0 sm:min-h-7 px-2.5 py-1 enabled:active:scale-[0.96] transition-[transform,color] duration-150 cursor-pointer",
										active
											? "silver-plate font-medium"
											: "text-white/80 hover:text-white",
									].join(" ")}
								>
									{item.label}
								</button>
							);
						})}
						<span className="text-white/75 tabular-nums pl-1">
							{filtered.length}
						</span>
					</div>

					<div className="relative inline-flex items-center gap-2 border-b border-white/40 focus-within:border-white focus-within:shadow-[inset_0_-1px_0_#ffffff] h-11 sm:h-7 transition-[border-color,box-shadow] duration-150">
						<Search
							aria-hidden="true"
							className="size-3.5 text-white/75 shrink-0"
						/>
						<input
							ref={filterInputRef}
							type="search"
							name="project-filter"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Escape" && query) {
									e.stopPropagation();
									setQuery("");
								}
							}}
							placeholder="e.g. PoseFit"
							aria-label="Filter projects"
							className="search-filter-input h-full w-36 sm:w-44 pe-11 sm:pe-6 bg-transparent text-sm sm:text-xs text-white placeholder:text-white/70 [&::-webkit-search-cancel-button]:hidden"
						/>
						<button
							type="button"
							tabIndex={query ? 0 : -1}
							aria-hidden={!query}
							disabled={!query}
							onClick={() => {
								setQuery("");
								filterInputRef.current?.focus();
							}}
							aria-label="Clear filter"
							className={[
								"absolute inset-y-0 end-0 inline-flex items-center justify-center w-11 sm:w-6 text-white/80 hover:text-white enabled:active:scale-[0.96] transition-[opacity,transform,color] duration-150",
								query
									? "opacity-100 cursor-pointer"
									: "opacity-0 pointer-events-none",
							].join(" ")}
						>
							<X className="size-3.5" aria-hidden="true" />
						</button>
					</div>
				</div>

				<div className="cad-hatch" aria-hidden="true" />
			</div>

			<div
				role="status"
				aria-live="polite"
				aria-atomic="true"
				className="sr-only"
			>
				{filtered.length === 0
					? `No projects match ${query}`
					: `${filtered.length} ${filtered.length === 1 ? "project" : "projects"} shown`}
			</div>

			<div className="bay-scroll -mx-2 px-2 flex-1 lg:min-h-0 lg:overflow-y-auto overscroll-none">
				{filtered.length === 0 ? (
					<div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-white/80">
						<p className="[text-wrap:pretty]">
							No projects match &ldquo;{query}&rdquo;.
						</p>
						<button
							type="button"
							onClick={() => {
								setQuery("");
								setTab("all");
								filterInputRef.current?.focus();
							}}
							className="min-h-11 lg:min-h-8 px-2.5 border border-white/35 text-white hover:bg-white hover:text-[var(--ground)] transition-colors cursor-pointer"
						>
							Clear filters
						</button>
					</div>
				) : (
					<div
						ref={gridRef}
						className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10 pb-8 pt-2"
					>
						{filtered.map((project, index) => {
							const isHovered = hoveredSlug === project.slug;
							const isDimmed = hoveredSlug !== null && !isHovered;
							return (
								<Link
									key={project.slug}
									to="/projects/$slug"
									params={{ slug: project.slug }}
									onMouseEnter={() => {
										preloadProject(project);
										setHoveredSlug(project.slug);
										playTick();
									}}
									onMouseLeave={() => {
										setHoveredSlug((prev) =>
											prev === project.slug ? null : prev,
										);
									}}
									onFocus={() => {
										preloadProject(project);
										setHoveredSlug(project.slug);
									}}
									onBlur={() => {
										setHoveredSlug((prev) =>
											prev === project.slug ? null : prev,
										);
									}}
									style={{
										animationDelay: `${Math.min(index, 6) * 45}ms`,
									}}
									className={[
										"grid-item-enter project-specimen flex flex-col gap-2 group transition-opacity duration-150",
										isDimmed ? "opacity-85" : "opacity-100",
									].join(" ")}
								>
									<div className="aspect-[16/10] w-full flex items-center justify-center overflow-hidden">
										{project.category === "hardware" ? (
											<ProgressiveCadPlate
												slug={project.slug}
												src={project.coverImage}
												alt=""
												active={isHovered || mobileActiveSlug === project.slug}
											/>
										) : (
											<PlateSprite
												src={project.coverImage}
												alt=""
												className="opacity-85 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
											/>
										)}
									</div>

									<div className="flex items-center gap-2.5 border-t border-white/25 px-2.5 py-2 lg:py-1.5 text-sm lg:text-xs text-white/90 group-hover:bg-white group-hover:text-[var(--ground)] group-hover:border-white group-focus-visible:bg-white group-focus-visible:text-[var(--ground)] transition-colors duration-150">
										<Y2kMark
											seed={project.mark.seed}
											archetype={project.mark.archetype}
											className="w-3.5 h-3.5 shrink-0"
										/>
										<span className="font-medium">{project.title}</span>
										<span className="ml-auto text-xs lg:text-[11px] opacity-80 tabular-nums shrink-0">
											{project.year}
										</span>
									</div>
								</Link>
							);
						})}
					</div>
				)}
			</div>
		</section>
	);

	return (
		<div
			onWheel={handleWheel}
			className="relative min-h-dvh lg:h-dvh w-full lg:overflow-hidden grid grid-cols-1 lg:grid-cols-[minmax(280px,36%)_minmax(0,1fr)] gap-8 lg:gap-0 px-5 py-6 sm:p-10 lg:p-12 text-white"
		>
			{/* Left anchor column: matches FrameShell top-bar alignment on mobile/tablet (zero layout jump) */}
			<div className="flex flex-col justify-between gap-6 lg:gap-0 lg:min-h-0 lg:pr-8 w-full">
				<header className="flex flex-col gap-3 lg:gap-4">
					<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 lg:block">
						<h1 className="font-display text-xl sm:text-3xl lg:text-6xl font-bold tracking-[-0.03em] leading-[0.94] [text-wrap:balance]">
							<span className="inline lg:block">Tika</span>{" "}
							<span className="inline lg:block">Capon</span>
						</h1>

						<nav
							aria-label="Primary"
							className="flex items-center gap-4 sm:gap-5 text-sm lg:hidden"
						>
							<Link
								to="/about"
								className="inline-flex items-center min-h-11 sm:min-h-7 px-2 -mr-2 sm:mr-0 sm:px-1 text-white/85 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
							>
								About
							</Link>
							<a
								href="https://x.com/iocapon"
								target="_blank"
								rel="noopener noreferrer"
								className="hidden sm:inline-flex items-center min-h-7 px-1 text-white/85 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
							>
								X
							</a>
							<a
								href="https://github.com/tika"
								target="_blank"
								rel="noopener noreferrer"
								className="hidden sm:inline-flex items-center min-h-7 px-1 text-white/85 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
							>
								GitHub
							</a>
							<a
								href="mailto:tika@capon.io"
								className="hidden sm:inline-flex items-center min-h-7 px-1 text-white/85 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
							>
								Email
							</a>
						</nav>
					</div>

					<p className="inline-flex items-center gap-2 -ms-1 -my-1 text-xs sm:text-sm text-white/90 w-fit">
						<span
							aria-hidden="true"
							className="inline-flex pointer-events-none"
						>
							<ChromeAutonomy width={36} height={36} muted />
						</span>
						Robotics &amp; Design
					</p>

					<nav
						aria-label="Primary"
						className="hidden lg:flex flex-wrap items-center justify-start gap-x-4 gap-y-2 text-xs text-white/80 pt-0.5"
					>
						<Link
							to="/about"
							className="inline-flex items-center min-h-7 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							About
						</Link>
						<a
							href="https://x.com/iocapon"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center min-h-7 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							X
						</a>
						<a
							href="https://github.com/tika"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center min-h-7 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							GitHub
						</a>
						<a
							href="mailto:tika@capon.io"
							className="inline-flex items-center min-h-7 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							Email
						</a>
					</nav>
				</header>

				{/* Desktop-only highlighted project selector + Show more toggle */}
				<div ref={selectorRef} className="hidden lg:flex flex-col gap-2">
					<ul
						aria-hidden={expanded}
						className={[
							"flex flex-col gap-1 w-full transition-opacity duration-150",
							expanded
								? "opacity-30 pointer-events-none select-none"
								: "opacity-100",
						].join(" ")}
					>
						{projects.map((project) => {
							const isActive = !expanded && project.slug === current.slug;
							return (
								<li key={project.slug}>
									<Link
										to="/projects/$slug"
										params={{ slug: project.slug }}
										tabIndex={expanded ? -1 : undefined}
										onMouseEnter={() => {
											preloadProject(project);
											if (!expanded && !isActive) {
												setActiveSlug(project.slug);
												playTick();
											}
										}}
										onFocus={() => {
											preloadProject(project);
											if (!expanded) setActiveSlug(project.slug);
										}}
										className={[
											"py-1.5 px-2.5 -mx-2.5 flex items-center gap-3 text-sm transition-colors duration-150 w-fit",
											isActive
												? "silver-plate"
												: "text-white/80 hover:text-white",
										].join(" ")}
									>
										<Y2kMark
											seed={project.mark.seed}
											archetype={project.mark.archetype}
											className="w-3.5 h-3.5 shrink-0"
										/>
										<span className="font-medium">{project.title}</span>
										<span className="text-xs opacity-75 tabular-nums">
											{project.year}
										</span>
									</Link>
								</li>
							);
						})}
					</ul>

					<button
						type="button"
						onMouseEnter={() => {
							void router.preloadRoute({ to: expanded ? "/" : "/projects" });
						}}
						onFocus={() => {
							void router.preloadRoute({ to: expanded ? "/" : "/projects" });
						}}
						onClick={() => toggleProjects()}
						aria-expanded={expanded}
						className={[
							"inline-flex items-center gap-2 min-h-7 text-xs enabled:active:scale-[0.96] transition-[transform,color] duration-150 self-start pt-1 cursor-pointer",
							expanded ? "text-white" : "text-white/80 hover:text-white",
						].join(" ")}
					>
						<span>{expanded ? "Show less" : "Show more"}</span>
						<kbd className="inline-block border border-white/40 px-1 text-[10px] leading-[1.35] text-white/75">
							{expanded ? "Esc" : "P"}
						</kbd>
					</button>
				</div>
			</div>

			{/* Main landmark: on mobile/tablet always shows all projects; on desktop toggles stage ↔ grid */}
			<main
				id="main-content"
				tabIndex={-1}
				className="relative flex flex-col lg:min-h-0 min-w-0"
			>
				{expanded ? (
					renderSpecimenGrid()
				) : (
					<>
						{/* Mobile / tablet: show all projects directly with zero highlight switcher */}
						<div className="lg:hidden flex flex-col gap-6">
							{renderSpecimenGrid()}
						</div>

						{/* Desktop: iconic single-plate stage */}
						<div className="hidden lg:flex relative flex-1 flex-col items-stretch justify-between min-h-0 min-w-0">
							<div className="relative w-full flex-1 flex items-center justify-center">
								<div key={current.slug} className="w-full max-w-[780px]">
									{current.category === "hardware" ? (
										<div className="aspect-[16/10] w-full flex items-center justify-center">
											<ProgressiveCadPlate
												slug={current.slug}
												src={current.coverImage}
												alt={current.coverAlt}
												active={false}
											/>
										</div>
									) : (
										<PlateSprite
											src={current.coverImage}
											alt={current.coverAlt}
										/>
									)}
								</div>
							</div>

							<div className="flex flex-col items-end justify-end pt-4">
								<p className="text-xs leading-[1.65] text-white/90 max-w-sm text-end [text-wrap:pretty]">
									{current.summary}
								</p>
							</div>
						</div>
					</>
				)}

				<footer className="sm:hidden pt-10 pb-2 flex flex-col gap-3">
					<div className="cad-hatch" aria-hidden="true" />
					<nav
						aria-label="Social"
						className="flex items-center justify-between text-sm text-white/85"
					>
						<a
							href="https://x.com/iocapon"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center min-h-11 px-2 -ml-2 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							X
						</a>
						<a
							href="https://github.com/tika"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center min-h-11 px-3 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							GitHub
						</a>
						<a
							href="mailto:tika@capon.io"
							className="inline-flex items-center min-h-11 px-2 -mr-2 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
						>
							Email
						</a>
					</nav>
				</footer>
			</main>
		</div>
	);
}
