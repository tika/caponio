import { createFileRoute } from "@tanstack/react-router";
import { formatDay, getTilDays } from "@/lib/til";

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
	loader: () => getTilDays(),
	component: Til,
});

function Til() {
	const tilDays = Route.useLoaderData();
	return (
		<div className="til">
			<nav>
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
			<main>
				<h1>Today I Learned</h1>
				{tilDays.map((day) => (
					<section key={day.date} id={day.date}>
						<h2>{formatDay(day.date)}</h2>
						<div dangerouslySetInnerHTML={{ __html: day.html }} />
					</section>
				))}
			</main>
		</div>
	);
}
