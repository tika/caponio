import { existsSync, readFileSync, statSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, expect, it } from "vitest";
import {
	HARDWARE_SPRITE_INDEX,
	PLATES_SPRITE_URL,
	ProgressiveCadPlate,
	SPRITE_GRID,
} from "@/components/PlateSprite";
import {
	FEATURED_PROJECTS,
	getNoteId,
	PROJECTS,
	projectSketchSrc,
} from "./projects";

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
			if (project.category === "hardware") {
				const sketch = projectSketchSrc(project);
				assert.isDefined(sketch);
				expectPublicFile(sketch);
			}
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

describe("hardware plates spritesheet", () => {
	const hardware = PROJECTS.filter(
		(project) => project.category === "hardware",
	);

	it("indexes exactly the hardware projects", () => {
		expect(new Set(Object.keys(HARDWARE_SPRITE_INDEX))).toEqual(
			new Set(hardware.map((project) => project.slug)),
		);
	});

	it("assigns each plate a unique tile inside the grid", () => {
		const occupied = new Set<string>();
		for (const [slug, [col, row]] of Object.entries(HARDWARE_SPRITE_INDEX)) {
			expect(Number.isInteger(col), slug).toBe(true);
			expect(Number.isInteger(row), slug).toBe(true);
			expect(col, slug).toBeGreaterThanOrEqual(0);
			expect(col, slug).toBeLessThan(SPRITE_GRID.cols);
			expect(row, slug).toBeGreaterThanOrEqual(0);
			expect(row, slug).toBeLessThan(SPRITE_GRID.rows);
			const tile = `${col},${row}`;
			expect(occupied.has(tile), `${slug} overlaps tile ${tile}`).toBe(false);
			occupied.add(tile);
		}
	});

	it("ships the sprite within the 250 KB budget", () => {
		const url = new URL(`../../public${PLATES_SPRITE_URL}`, import.meta.url);
		const sprite = statSync(url);
		expect(sprite.isFile()).toBe(true);
		expect(sprite.size).toBeLessThanOrEqual(250 * 1024);
	});

	it("preloads the sprite as an image in the root route", () => {
		const route = new URL("../routes/__root.tsx", import.meta.url);
		const links = readFileSync(route, "utf8").match(/\{[^{}]*\}/g) ?? [];
		expect(
			links.some(
				(link) =>
					link.includes('rel: "preload"') &&
					link.includes(`href: "${PLATES_SPRITE_URL}"`) &&
					link.includes('as: "image"'),
			),
		).toBe(true);
	});

	for (const { slug, coverImage } of hardware) {
		it(`renders the indexed sprite tile for ${slug} before hydration`, () => {
			const html = renderToStaticMarkup(
				createElement(ProgressiveCadPlate, {
					slug,
					src: coverImage,
					alt: slug,
					active: true,
				}),
			);
			const [col, row] = HARDWARE_SPRITE_INDEX[slug];
			const { cols, rows } = SPRITE_GRID;
			const x = (col / Math.max(1, cols - 1)) * 100;
			const y = (row / Math.max(1, rows - 1)) * 100;
			expect(html).toContain(`background-image:url(${PLATES_SPRITE_URL})`);
			expect(html).toContain(`background-size:${cols * 100}% ${rows * 100}%`);
			expect(html).toContain(`background-position:${x}% ${y}%`);
		});
	}
});
