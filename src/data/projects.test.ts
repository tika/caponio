import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, expect, it } from "vitest";
import { ProgressiveCadPlate } from "@/components/PlateSprite";
import { columns, revision, slugs, sources } from "./plates.json";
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
		it(`has a short introduction and valid links for ${project.slug}`, () => {
			const [before, link, after] = project.intro;
			expect(`${before}${link.label}${after}`.length).toBeLessThanOrEqual(240);
			for (const { label, href } of [link, ...project.links]) {
				expect(label.trim()).not.toBe("");
				if (href.startsWith("/")) expectPublicFile(href);
				else expect(new URL(href).protocol).toBe("https:");
			}
		});
		it(`ships the art and has unique note anchors for ${project.slug}`, () => {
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
		});
	}
});

describe("hardware plates spritesheet", () => {
	const hardware = PROJECTS.filter(
		(project) => project.category === "hardware",
	);

	const spriteUrl = `/projects/plates-sprite.webp?v=${revision}`;

	it("matches the hardware covers in catalogue order", () => {
		expect(slugs).toEqual(hardware.map((project) => project.slug));
		const hash = createHash("sha256");
		for (const { coverImage } of hardware) {
			hash.update(
				readFileSync(new URL(`../../public${coverImage}`, import.meta.url)),
			);
		}
		expect(hash.digest("hex"), "Run pnpm plates:sprite").toBe(sources);
	});

	it("versions the deployed sprite and stays within the 250 KB budget", () => {
		const sprite = readFileSync(
			new URL(`../../public${spriteUrl}`, import.meta.url),
		);
		expect(sprite.length).toBeLessThanOrEqual(250 * 1024);
		expect(createHash("sha256").update(sprite).digest("hex").slice(0, 12)).toBe(
			revision,
		);
	});

	for (const [index, { slug, coverImage }] of hardware.entries()) {
		it(`renders the indexed sprite tile for ${slug} before hydration`, () => {
			const html = renderToStaticMarkup(
				createElement(ProgressiveCadPlate, {
					slug,
					src: coverImage,
					alt: slug,
					active: true,
				}),
			);
			const rows = Math.ceil(hardware.length / columns);
			const x = ((index % columns) / Math.max(1, columns - 1)) * 100;
			const y = (Math.floor(index / columns) / Math.max(1, rows - 1)) * 100;
			expect(html).toContain(`rel="preload" href="${spriteUrl}" as="image"`);
			expect(html).toContain(`background-image:url(${spriteUrl})`);
			expect(html).toContain(
				`background-size:${columns * 100}% ${rows * 100}%`,
			);
			expect(html).toContain(`background-position:${x}% ${y}%`);
		});
	}
});
