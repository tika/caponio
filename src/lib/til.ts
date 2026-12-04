// Today I Learned: one markdown file per day in /til, named YYYY-MM-DD.md.
// Files are bundled at build time, so a new entry ships with the next deploy.

const files = import.meta.glob("/til/*.md", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

export type TilDay = {
	date: string; // YYYY-MM-DD
	html: string; // rendered bullet list
};

export const tilDays: TilDay[] = Object.entries(files)
	.map(([path, raw]) => ({
		date: path.split("/").pop()?.replace(/\.md$/, "") ?? "",
		html: renderBullets(raw),
	}))
	.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date))
	.sort((a, b) => b.date.localeCompare(a.date));

// Dates are calendar days, read as UTC so they never shift with the server's timezone.
export function dayToDate(date: string) {
	return new Date(`${date}T00:00:00Z`);
}

export function formatDay(date: string) {
	return dayToDate(date).toLocaleDateString("en-GB", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

export function escapeHtml(text: string) {
	return text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

// Inline markdown: `code`, [text](url), **bold**, *italic*.
function renderInline(text: string) {
	return escapeHtml(text)
		.replace(/`([^`]+)`/g, "<code>$1</code>")
		.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
		.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
		.replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

// Bullet lists with nesting by indent ("- " or "* "). Other lines become paragraphs.
function renderBullets(markdown: string) {
	let html = "";
	const depths: number[] = []; // indent of each open <ul>

	const closeTo = (indent: number) => {
		while (depths.length && depths[depths.length - 1] > indent) {
			html += "</li></ul>";
			depths.pop();
		}
	};

	for (const line of markdown.split("\n")) {
		if (!line.trim()) continue;
		const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);

		if (!bullet) {
			closeTo(-1);
			html += `<p>${renderInline(line.trim())}</p>`;
			continue;
		}

		const indent = bullet[1].replace(/\t/g, "  ").length;
		closeTo(indent);
		const top = depths[depths.length - 1];

		if (top === undefined || indent > top) {
			html += "<ul><li>";
			depths.push(indent);
		} else {
			html += "</li><li>";
		}
		html += renderInline(bullet[2]);
	}

	closeTo(-1);
	return html;
}
