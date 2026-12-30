import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FEATURED_PROJECTS, getNoteId, PROJECTS } from "./projects";

function expectPublicFile(path: string) {
	const url = new URL(`../../public${path}`, import.meta.url);
	expect(existsSync(url), path).toBe(true);
}

describe("project catalogue", () => {
	it("provides an unambiguous detail route and a featured stage", () => {
		expect(new Set(PROJECTS.map((project) => project.slug)).size).toBe(
			PROJECTS.length,
		);
		expect(FEATURED_PROJECTS.length).toBeGreaterThan(0);
	});

	for (const project of PROJECTS) {
		it(`has a short introduction with one context link for ${project.slug}`, () => {
			expect(project.intro.length).toBeLessThanOrEqual(240);
			expect(project.intro.split(project.context.name)).toHaveLength(2);
		});
		it(`ships the art and resolves the note callouts for ${project.slug}`, () => {
			expectPublicFile(project.coverImage);
			expectPublicFile(`/og/${project.slug}.png`);
			expect(project.notes.filter((note) => note.galleryAfter)).toHaveLength(1);
			for (const media of project.media) {
				if (media.src.startsWith("/")) expectPublicFile(media.src);
			}

			const noteIds = new Set(project.notes.map(getNoteId));
			expect(noteIds.size).toBe(project.notes.length);
			for (const part of project.callouts ?? []) {
				if (part.noteId)
					expect(noteIds.has(part.noteId), part.noteId).toBe(true);
			}
		});
	}
});
