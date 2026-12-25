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
		<InstrumentLayout
			projects={FEATURED_PROJECTS}
			allProjects={PROJECTS}
			defaultExpanded
		/>
	);
}
