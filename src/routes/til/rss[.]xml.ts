import { createFileRoute } from "@tanstack/react-router";
import {
	CACHE_HEADER,
	dayToDate,
	escapeHtml,
	formatDay,
	loadTilDays,
} from "@/lib/til";

const SITE = "https://capon.io";

export const Route = createFileRoute("/til/rss.xml")({
	server: {
		handlers: {
			GET: async () => {
				const items = (await loadTilDays())
					.map((day) => {
						const link = `${SITE}/til#${day.date}`;
						return `<item>
<title>${escapeHtml(formatDay(day.date))}</title>
<link>${link}</link>
<guid isPermaLink="true">${link}</guid>
<pubDate>${dayToDate(day.date).toUTCString()}</pubDate>
<description>${escapeHtml(day.html)}</description>
</item>`;
					})
					.join("\n");

				const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Tika Capon: TIL</title>
<link>${SITE}/til</link>
<atom:link href="${SITE}/til/rss.xml" rel="self" type="application/rss+xml"/>
<description>Today I learned, day by day.</description>
<language>en-gb</language>
${items}
</channel>
</rss>`;

				return new Response(xml, {
					headers: {
						"Content-Type": "application/rss+xml; charset=utf-8",
						"Cache-Control": CACHE_HEADER,
					},
				});
			},
		},
	},
});
