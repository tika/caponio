import { createFileRoute } from "@tanstack/react-router";
import { InstrumentLayout } from "@/components/layouts/InstrumentLayout";
import { FEATURED_PROJECTS, PROJECTS } from "@/data/projects";

export const Route = createFileRoute("/projects/")({
	head: () => ({
		meta: [
			{ title: "Projects / Tika Capon" },
			{ property: "og:title", content: "Projects / Tika Capon" },
		],
	}),
	component: ProjectsIndexRoute,
});

function ProjectsIndexRoute() {
	return (
		<div className="relative blue-ground min-h-dvh">
			<div
				aria-hidden="true"
				className="film-grain pointer-events-none fixed inset-0 z-40 opacity-[0.06] mix-blend-overlay"
			/>
			<InstrumentLayout
				projects={FEATURED_PROJECTS}
				allProjects={PROJECTS}
				defaultExpanded
			/>
		</div>
	);
}
