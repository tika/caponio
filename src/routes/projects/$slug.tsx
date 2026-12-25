import {
	createFileRoute,
	Link,
	notFound,
	useCanGoBack,
	useRouter,
} from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FrameShell } from "@/components/FrameShell";
import { InteractivePlate } from "@/components/InteractivePlate";
import { Y2kMark } from "@/components/Y2kMark";
import {
	getNoteId,
	getProjectBySlug,
	PROJECTS,
	type ProjectCallout,
} from "@/data/projects";

export const Route = createFileRoute("/projects/$slug")({
	loader: ({ params }) => {
		const project = getProjectBySlug(params.slug);
		if (!project) {
			throw notFound();
		}
		return project;
	},
	head: ({ loaderData }) => {
		const title = loaderData
			? `${loaderData.title} / Tika Capon`
			: "Project / Tika Capon";
		const description = loaderData?.summary ?? "Robotics & Design";
		const ogImage = loaderData
			? `https://capon.io/og/${loaderData.slug}.png`
			: "https://capon.io/opengraph-image.png";
		return {
			meta: [
				{ title },
				{ name: "description", content: description },
				{ property: "og:title", content: title },
				{ property: "og:description", content: description },
				{ property: "og:image", content: ogImage },
				{ property: "og:image:width", content: "2400" },
				{ property: "og:image:height", content: "1260" },
				{ name: "twitter:title", content: title },
				{ name: "twitter:description", content: description },
				{ name: "twitter:image", content: ogImage },
			],
		};
	},
	component: ProjectDetailPage,
});

function ProjectDetailPage() {
	const project = Route.useLoaderData();
	const router = useRouter();
	const canGoBack = useCanGoBack();
	const currentIndex = PROJECTS.findIndex((p) => p.slug === project.slug);
	const prevProject =
		PROJECTS[(currentIndex - 1 + PROJECTS.length) % PROJECTS.length];
	const nextProject = PROJECTS[(currentIndex + 1) % PROJECTS.length];
	const [highlightedNoteId, setHighlightedNoteId] = useState<string | null>(
		null,
	);
	const highlightTimerRef = useRef<number | null>(null);

	useEffect(() => {
		return () => {
			if (highlightTimerRef.current !== null) {
				window.clearTimeout(highlightTimerRef.current);
			}
		};
	}, []);

	const handleSelectPart = (callout: ProjectCallout) => {
		if (!callout.noteId) return;
		const target = document.getElementById(`note-${callout.noteId}`);
		if (!target) return;
		const reducedMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		target.scrollIntoView({
			behavior: reducedMotion ? "auto" : "smooth",
			block: "start",
		});
		setHighlightedNoteId(callout.noteId);
		if (highlightTimerRef.current !== null) {
			window.clearTimeout(highlightTimerRef.current);
		}
		highlightTimerRef.current = window.setTimeout(() => {
			setHighlightedNoteId(null);
		}, 1400);
	};

	return (
		<FrameShell wide>
			<article className="pb-16 flex flex-col gap-16">
				{/* Asymmetric 2-column layout matching Instrument full width with a compact sticky sidebar and generous write-up bay */}
				<div className="grid grid-cols-1 lg:grid-cols-[minmax(240px,24%)_minmax(0,1fr)] gap-10 lg:gap-16 items-start">
					{/* Leading column: sticky identity, Redaction 35 title, hatch band, files & links */}
					<header className="lg:sticky lg:top-12 flex flex-col gap-6 min-w-0">
						<div className="flex items-center justify-between gap-4 text-xs text-white/80">
							<Link
								to="/"
								onClick={(e) => {
									if (
										canGoBack &&
										!e.metaKey &&
										!e.ctrlKey &&
										!e.shiftKey &&
										!e.altKey &&
										e.button === 0
									) {
										e.preventDefault();
										router.history.back();
									}
								}}
								className="inline-flex items-center gap-1.5 min-h-10 lg:min-h-7 hover:text-white underline-offset-4 hover:underline transition-colors duration-150"
							>
								<ArrowLeft
									className="w-3.5 h-3.5 shrink-0"
									aria-hidden="true"
								/>
								<span>Back</span>
							</Link>
							<span className="tabular-nums">{project.date}</span>
						</div>

						<div className="flex flex-col gap-3.5 sm:gap-4">
							<h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] leading-[1.02] text-white [text-wrap:balance]">
								{project.title}
							</h1>

							<p className="text-sm leading-[1.7] text-white/85 [text-wrap:pretty]">
								{project.summary}
							</p>
						</div>

						<div className="cad-hatch" aria-hidden="true" />

						{project.links.length > 0 && (
							<ul className="flex flex-col gap-1 lg:gap-2 text-xs">
								{project.links.map((link) => (
									<li key={`${link.kind}-${link.label}`}>
										<a
											href={link.href}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center min-h-10 lg:min-h-6 text-white/85 hover:text-white underline decoration-white/40 hover:decoration-white underline-offset-4 transition-colors duration-150"
										>
											{link.label}
										</a>
									</li>
								))}
							</ul>
						)}
					</header>

					{/* Trailing column: interactive CAD hardware plate + spaced technical notes */}
					<div className="flex flex-col gap-14 min-w-0">
						<div className="w-full flex flex-col items-center">
							<InteractivePlate
								src={project.coverImage}
								alt={project.title}
								callouts={project.callouts}
								onSelectPart={handleSelectPart}
								className="max-h-[58vh]"
							/>
						</div>

						<div className="flex flex-col gap-10 max-w-[60ch]">
							{project.notes.map((note) => {
								const noteId = getNoteId(note);
								const isHighlighted = highlightedNoteId === noteId;
								return (
									<section
										key={note.heading}
										id={`note-${noteId}`}
										className="scroll-mt-12 flex flex-col gap-2.5"
									>
										<h2
											className={`font-display text-2xl font-bold tracking-[-0.02em] leading-[1.15] w-fit transition-colors duration-200 ease-out motion-reduce:transition-none ${
												isHighlighted
													? "bg-white text-[var(--ground)] px-2 -mx-2"
													: "text-white"
											}`}
										>
											{note.heading}
										</h2>
										<p className="text-sm leading-[1.7] text-white/80 [text-wrap:pretty]">
											{note.body}
										</p>
									</section>
								);
							})}
						</div>

						{project.media && project.media.length > 0 && (
							<div className="flex flex-col gap-10">
								{project.media.map((item) => (
									<figure key={item.src} className="flex flex-col gap-2.5">
										{item.type === "video" ? (
											<video
												src={item.src}
												aria-label={item.alt}
												controls
												playsInline
												muted
												loop
												className="w-full block bg-black/20"
											/>
										) : (
											<img
												src={item.src}
												alt={item.alt}
												loading="lazy"
												className="w-full block"
												draggable={false}
											/>
										)}
										{item.caption && (
											<figcaption className="text-xs text-white/60 [text-wrap:pretty]">
												{item.caption}
											</figcaption>
										)}
									</figure>
								))}
							</div>
						)}
					</div>
				</div>

				{/* Footer pagination separated by a crisp 45° CAD section hatch */}
				<div className="flex flex-col gap-6">
					<div className="cad-hatch" aria-hidden="true" />
					<nav
						aria-label="Project pagination"
						className="flex flex-wrap items-center justify-between gap-6 text-xs"
					>
						<Link
							to="/projects/$slug"
							params={{ slug: prevProject.slug }}
							className="inline-flex items-center gap-2.5 text-white/75 hover:text-white transition-colors duration-150 min-w-0"
						>
							<ArrowLeft className="w-3.5 h-3.5 shrink-0" />
							<Y2kMark
								seed={prevProject.mark.seed}
								archetype={prevProject.mark.archetype}
								className="w-3.5 h-3.5 shrink-0"
							/>
							<span className="truncate">{prevProject.title}</span>
						</Link>

						<Link
							to="/projects/$slug"
							params={{ slug: nextProject.slug }}
							className="inline-flex items-center gap-2.5 text-white/75 hover:text-white transition-colors duration-150 text-end min-w-0"
						>
							<span className="truncate">{nextProject.title}</span>
							<Y2kMark
								seed={nextProject.mark.seed}
								archetype={nextProject.mark.archetype}
								className="w-3.5 h-3.5 shrink-0"
							/>
							<ArrowRight className="w-3.5 h-3.5 shrink-0" />
						</Link>
					</nav>
				</div>
			</article>
		</FrameShell>
	);
}
