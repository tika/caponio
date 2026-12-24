import {
	createFileRoute,
	Link,
	notFound,
	useCanGoBack,
	useRouter,
} from "@tanstack/react-router";
import {
	ArrowLeft,
	ArrowRight,
	ArrowUpRight,
	Box,
	Code2,
	FileText,
	Play,
} from "lucide-react";
import { FrameShell } from "@/components/FrameShell";
import { InteractivePlate } from "@/components/InteractivePlate";
import { Y2kMark } from "@/components/Y2kMark";
import {
	getProjectBySlug,
	PROJECTS,
	type ProjectLinkKind,
} from "@/data/projects";

export const Route = createFileRoute("/projects/$slug")({
	loader: ({ params }) => {
		const project = getProjectBySlug(params.slug);
		if (!project) {
			throw notFound();
		}
		return project;
	},
	head: ({ loaderData }) => ({
		meta: [
			{
				title: loaderData
					? `${loaderData.title} — Tika Capon`
					: "Project — Tika Capon",
			},
		],
	}),
	component: ProjectDetailPage,
});

function ResourceIcon({ kind }: { kind: ProjectLinkKind }) {
	switch (kind) {
		case "pdf":
			return <FileText className="w-3.5 h-3.5 shrink-0 text-white/70" />;
		case "video":
			return <Play className="w-3.5 h-3.5 shrink-0 text-white/70" />;
		case "cad":
			return <Box className="w-3.5 h-3.5 shrink-0 text-white/70" />;
		case "repo":
			return <Code2 className="w-3.5 h-3.5 shrink-0 text-white/70" />;
		default:
			return <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-white/70" />;
	}
}

function ProjectDetailPage() {
	const project = Route.useLoaderData();
	const router = useRouter();
	const canGoBack = useCanGoBack();
	const currentIndex = PROJECTS.findIndex((p) => p.slug === project.slug);
	const prevProject =
		PROJECTS[(currentIndex - 1 + PROJECTS.length) % PROJECTS.length];
	const nextProject = PROJECTS[(currentIndex + 1) % PROJECTS.length];

	return (
		<FrameShell>
			<article className="pb-16 flex flex-col gap-16">
				{/* Asymmetric 2-column specification layout aligned with Instrument */}
				<div className="grid grid-cols-1 lg:grid-cols-[minmax(0,38%)_minmax(0,1fr)] gap-12 lg:gap-16 items-start">
					{/* Leading column: sticky identity, Redaction 35 title, hatch band, files & links */}
					<header className="lg:sticky lg:top-12 flex flex-col gap-6 min-w-0">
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
							className="inline-flex items-center gap-2 text-xs text-white/75 hover:text-white underline-offset-4 hover:underline transition-colors duration-150 w-fit"
						>
							<ArrowLeft className="w-3.5 h-3.5 shrink-0" />
							<span>Back</span>
						</Link>

						<div className="flex flex-col gap-3.5 sm:gap-4">
							<div className="flex items-center gap-3 text-xs text-white/75">
								<Y2kMark
									seed={project.mark.seed}
									archetype={project.mark.archetype}
									className="w-4 h-4 text-white shrink-0"
								/>
								<span className="tabular-nums">{project.year}</span>
							</div>

							<h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] leading-[1.02] text-white [text-wrap:balance]">
								{project.title}
							</h1>

							<p className="text-sm leading-[1.7] text-white/85 [text-wrap:pretty]">
								{project.summary}
							</p>
						</div>

						<div className="cad-hatch" aria-hidden="true" />

						{project.links.length > 0 && (
							<ul className="flex flex-col gap-2.5 text-xs">
								{project.links.map((link) => (
									<li key={`${link.kind}-${link.label}`}>
										<a
											href={link.href}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center gap-2 text-white/80 hover:text-white underline-offset-4 hover:underline transition-colors duration-150"
										>
											<ResourceIcon kind={link.kind} />
											<span>{link.label}</span>
											<ArrowUpRight className="w-3 h-3 text-white/50 shrink-0" />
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
								slug={project.slug}
								src={project.coverImage}
								alt={project.title}
								className="max-h-[58vh]"
							/>
						</div>

						<div className="flex flex-col gap-10 max-w-xl">
							{project.notes.map((note) => (
								<section key={note.heading} className="flex flex-col gap-2.5">
									<h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-white leading-[1.15]">
										{note.heading}
									</h2>
									<p className="text-sm leading-[1.7] text-white/80 [text-wrap:pretty]">
										{note.body}
									</p>
								</section>
							))}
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
