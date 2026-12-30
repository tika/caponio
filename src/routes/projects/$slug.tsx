import {
	createFileRoute,
	Link,
	notFound,
	useCanGoBack,
	useRouter,
} from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { FrameShell } from "@/components/FrameShell";
import { ProjectGallery } from "@/components/ProjectGallery";
import { Y2kMark } from "@/components/Y2kMark";
import {
	getNoteId,
	getProjectBySlug,
	PROJECTS,
	projectSketchSrc,
} from "@/data/projects";
import { isVideoMedia, preloadProjectMedia } from "@/lib/preloadMedia";

const SITE = "https://capon.io";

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
		const projectUrl = loaderData && `${SITE}/projects/${loaderData.slug}`;
		const ogImage = loaderData
			? `${SITE}/og/${loaderData.slug}.png`
			: `${SITE}/opengraph-image.png?v=3`;
		const imageAlt = loaderData?.coverAlt ?? title;
		const links: { rel: string; href: string; as?: "image" }[] = [];
		if (projectUrl) links.push({ rel: "canonical", href: projectUrl });
		if (loaderData && !isVideoMedia(loaderData.media[0].src)) {
			const [hero, side] = loaderData.media;
			links.push({ rel: "preload", as: "image", href: hero.src });
			if (hero.view === "phone" && side && !isVideoMedia(side.src)) {
				links.push({ rel: "preload", as: "image", href: side.src });
			}
		}
		return {
			links,
			meta: [
				{ title },
				{ name: "description", content: description },
				{ property: "og:title", content: title },
				{ property: "og:description", content: description },
				...(projectUrl ? [{ property: "og:url", content: projectUrl }] : []),
				{ property: "og:image", content: ogImage },
				{ property: "og:image:alt", content: imageAlt },
				{ property: "og:image:width", content: "2400" },
				{ property: "og:image:height", content: "1260" },
				{ name: "twitter:title", content: title },
				{ name: "twitter:description", content: description },
				{ name: "twitter:image", content: ogImage },
				{ name: "twitter:image:alt", content: imageAlt },
			],
		};
	},
	component: ProjectDetailPage,
});

function ProjectDetailPage() {
	const project = Route.useLoaderData();
	const sketch = projectSketchSrc(project);
	const [before, after] = project.intro.split(project.context.name);
	const router = useRouter();
	const canGoBack = useCanGoBack();
	const currentIndex = PROJECTS.findIndex((p) => p.slug === project.slug);
	const prevProject =
		PROJECTS[(currentIndex - 1 + PROJECTS.length) % PROJECTS.length];
	const nextProject = PROJECTS[(currentIndex + 1) % PROJECTS.length];

	return (
		<FrameShell wide>
			<article className="flex flex-col gap-10 lg:gap-16">
				<div className="project-detail">
					<header className="project-meta min-w-0 flex flex-col gap-5">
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
								className="inline-flex items-center gap-1.5 min-h-11 lg:min-h-7 hover:text-white underline-offset-4 hover:underline transition-colors duration-150"
							>
								<ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
								<span>Back</span>
							</Link>
							<span className="tabular-nums text-end">
								{project.status
									? `${project.date} / ${project.status}`
									: project.date}
							</span>
						</div>

						<h1 className="project-title font-display font-bold tracking-[-0.025em] leading-[1.04]">
							{project.title}
						</h1>
						<p className="max-w-[60ch] text-sm leading-[1.75] text-pretty">
							{before}
							<a
								href={project.context.href}
								target="_blank"
								rel="noopener noreferrer"
								className="underline underline-offset-4 hover:no-underline"
							>
								{project.context.name}
							</a>
							{after}
						</p>

						{project.links.length > 0 && (
							<ul className="flex flex-col text-xs">
								{project.links.map((link) => (
									<li key={link.href}>
										<a
											href={link.href}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center gap-2 min-h-11 lg:min-h-8 underline underline-offset-4 hover:no-underline"
										>
											{link.label}
											<ArrowUpRight size={14} aria-hidden="true" />
										</a>
									</li>
								))}
							</ul>
						)}

						{sketch && (
							<img
								src={sketch}
								alt={`${project.title} CAD line drawing`}
								width={720}
								height={540}
								decoding="sync"
								fetchPriority="high"
								draggable={false}
								className="mt-2 h-auto w-full max-w-90 select-none pointer-events-none"
							/>
						)}
					</header>
					<div className="flex min-w-0 flex-col gap-10 lg:gap-14">
						{project.notes.map((note) => (
							<section
								key={getNoteId(note)}
								id={`note-${getNoteId(note)}`}
								className="flex flex-col gap-4"
							>
								<h2 className="font-display text-xl sm:text-2xl font-bold leading-tight">
									{note.heading}
								</h2>
								<p className="max-w-[60ch] text-base leading-[1.75] text-pretty">
									{note.body}
								</p>
								{note.galleryAfter && (
									<div className="mt-4">
										<ProjectGallery key={project.slug} media={project.media} />
									</div>
								)}
							</section>
						))}
					</div>
				</div>
				{/* Footer pagination separated by a crisp 45° CAD section hatch */}
				<div className="flex flex-col gap-6">
					<div className="cad-hatch" aria-hidden="true" />
					<nav
						aria-label="Project pagination"
						className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-xs"
					>
						<Link
							to="/projects/$slug"
							params={{ slug: prevProject.slug }}
							onMouseEnter={() => preloadProjectMedia(prevProject, "hero")}
							onFocus={() => preloadProjectMedia(prevProject, "hero")}
							className="inline-flex min-h-11 items-center gap-2.5 text-white/85 hover:text-white transition-colors duration-150 min-w-0 lg:min-h-0"
						>
							<ArrowLeft className="size-3.5 shrink-0" />
							<Y2kMark
								seed={prevProject.mark.seed}
								archetype={prevProject.mark.archetype}
								className="size-3.5 shrink-0"
							/>
							<span className="truncate">{prevProject.title}</span>
						</Link>

						<Link
							to="/projects/$slug"
							params={{ slug: nextProject.slug }}
							onMouseEnter={() => preloadProjectMedia(nextProject, "hero")}
							onFocus={() => preloadProjectMedia(nextProject, "hero")}
							className="ms-auto inline-flex min-h-11 items-center gap-2.5 text-white/85 hover:text-white transition-colors duration-150 text-end min-w-0 lg:min-h-0"
						>
							<span className="truncate">{nextProject.title}</span>
							<Y2kMark
								seed={nextProject.mark.seed}
								archetype={nextProject.mark.archetype}
								className="size-3.5 shrink-0"
							/>
							<ArrowRight className="size-3.5 shrink-0" />
						</Link>
					</nav>
				</div>
			</article>
		</FrameShell>
	);
}
