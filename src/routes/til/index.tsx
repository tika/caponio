import { createFileRoute } from "@tanstack/react-router";
import { formatDay, tilDays } from "@/lib/til";

export const Route = createFileRoute("/til/")({
	head: () => ({
		meta: [{ title: "TIL / Tika Capon" }],
		links: [
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,200..900;1,7..72,200..900&display=swap",
			},
			{
				rel: "alternate",
				type: "application/rss+xml",
				title: "Tika Capon: TIL",
				href: "/til/rss.xml",
			},
		],
	}),
	component: Til,
});

function Til() {
	return (
		<div className="til" style={{ display: "flex", alignItems: "flex-start" }}>
			<nav
				style={{
					position: "sticky",
					top: 0,
					maxHeight: "100vh",
					overflowY: "auto",
					padding: "0 2em 0 1em",
					flexShrink: 0,
				}}
			>
				<p>
					<a href="/">capon.io</a> / til
					<br />
					<a href="/til/rss.xml">rss</a>
				</p>
				<ul>
					{tilDays.map((day) => (
						<li key={day.date}>
							<a href={`#${day.date}`}>{day.date}</a>
						</li>
					))}
				</ul>
			</nav>
			<main style={{ maxWidth: "40em", paddingBottom: "50vh" }}>
				<h1>Today I Learned</h1>
				{tilDays.map((day) => (
					<section key={day.date} id={day.date}>
						<h2>{formatDay(day.date)}</h2>
						{/* biome-ignore lint/security/noDangerouslySetInnerHtml: rendered from my own markdown files */}
						<div dangerouslySetInnerHTML={{ __html: day.html }} />
					</section>
				))}
			</main>
		</div>
	);
}
