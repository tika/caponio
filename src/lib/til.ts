import { createServerFn } from "@tanstack/react-start";
import { setResponseHeaders } from "@tanstack/react-start/server";

export type TilDay = {
	date: string;
	html: string;
};

const SOURCE = { owner: "tika", repo: "text", path: "til" };
const CACHE_MS = 60_000;
export const CACHE_HEADER =
	"public, max-age=0, s-maxage=60, stale-while-revalidate=86400";

const QUERY = `query($owner: String!, $repo: String!, $expression: String!) {
	repository(owner: $owner, name: $repo) {
		object(expression: $expression) {
			... on Tree { entries { name object { ... on Blob { text } } } }
		}
	}
}`;

type TreeResponse = {
	data?: {
		repository?: {
			object?: {
				entries?: { name: string; object?: { text?: string | null } }[];
			} | null;
		} | null;
	};
	errors?: { message: string }[];
};

let cache: { at: number; days: TilDay[] } | undefined;

async function fetchTilDays(): Promise<TilDay[]> {
	const token = process.env.TIL_GITHUB_TOKEN;
	if (!token) throw new Error("TIL_GITHUB_TOKEN is not set");

	const res = await fetch("https://api.github.com/graphql", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
			"User-Agent": "capon.io",
		},
		body: JSON.stringify({
			query: QUERY,
			variables: {
				owner: SOURCE.owner,
				repo: SOURCE.repo,
				expression: `HEAD:${SOURCE.path}`,
			},
		}),
	});
	if (!res.ok) throw new Error(`GitHub responded ${res.status}`);

	const json = (await res.json()) as TreeResponse;
	if (json.errors?.length) throw new Error(json.errors[0].message);

	return (json.data?.repository?.object?.entries ?? [])
		.map((entry) => ({
			date: entry.name.replace(/\.md$/, ""),
			text: entry.object?.text ?? "",
		}))
		.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date))
		.map((day) => ({ date: day.date, html: renderBullets(day.text) }))
		.sort((a, b) => b.date.localeCompare(a.date));
}

export async function loadTilDays(): Promise<TilDay[]> {
	if (cache && Date.now() - cache.at < CACHE_MS) return cache.days;
	try {
		cache = { at: Date.now(), days: await fetchTilDays() };
	} catch (error) {
		if (!cache) throw error;
		console.error("[til] using stale entries", error);
	}
	return cache.days;
}

export const getTilDays = createServerFn({ method: "GET" }).handler(
	async () => {
		setResponseHeaders(new Headers({ "Cache-Control": CACHE_HEADER }));
		return loadTilDays();
	},
);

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

function renderInline(text: string) {
	return escapeHtml(text)
		.replace(/`([^`]+)`/g, "<code>$1</code>")
		.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
		.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
		.replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function renderBullets(markdown: string) {
	let html = "";
	const depths: number[] = [];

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
