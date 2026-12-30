import type { Y2kArchetype } from "@/components/Y2kMark";

export type ProjectCategory = "hardware" | "software";

export type ProjectLinkKind = "web" | "pdf" | "video" | "cad" | "repo";

export interface ProjectLink {
	label: string;
	href: string;
	kind: ProjectLinkKind;
}

export interface ProjectMedia {
	view: "closeup" | "screen" | "phone" | "frame";
	src: string;
	alt: string;
	caption: string;
}

export type CalloutShape =
	| { rect: [number, number, number, number] }
	| { ellipse: [number, number, number, number] }
	| { path: string; anchor: [number, number] };

export interface ProjectCallout {
	id: string;
	label: string;
	/** Geometry in 1200×750 plate space (calibrate with scripts/calibrate-plate.py) */
	shape: CalloutShape;
	/** Preferred side for the auto-routed 45° leader line */
	side?: "left" | "right" | "top" | "bottom";
	/** Optional explicit elbow override in 1200×750 space */
	elbow?: [number, number];
	/** Optional note section id to scroll to when clicked */
	noteId?: string;
}

export interface ProjectNote {
	id?: string;
	heading: string;
	body: string;
	galleryAfter?: boolean;
}

export function getNoteId(note: ProjectNote): string {
	return (
		note.id ??
		note.heading
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-|-$/g, "")
	);
}

export interface Project {
	slug: string;
	title: string;
	year: string;
	date: string;
	category: ProjectCategory;
	featured?: boolean;
	summary: string;
	context: { name: string; href: string };
	intro: string;
	coverImage: string;
	coverAlt: string;
	mark: {
		seed: string;
		archetype?: Y2kArchetype;
	};
	callouts?: ProjectCallout[];
	media: [ProjectMedia, ...ProjectMedia[]];
	notes: ProjectNote[];
	links: ProjectLink[];
}

export const PROJECTS: Project[] = [
	{
		slug: "oscar-radio",
		title: "OSCAR Radio",
		year: "2023",
		date: "2023",
		category: "software",
		featured: true,
		coverImage: "/projects/oscar-logo.svg",
		coverAlt: "OSCAR Radio’s wordmark.",
		mark: { seed: "oscar-radio", archetype: "rotary" },
		summary:
			"The live player, programme schedule and archive for Oundle School’s student radio station.",
		context: {
			name: "Oundle School",
			href: "https://www.oundleschool.org.uk/",
		},
		intro:
			"I built the website for OSCAR Radio, the student station at Oundle School. You can listen live, check the weekly schedule or find a recording by searching for a friend who was on air.",
		notes: [
			{
				id: "on-air",
				heading: "Finding a show by its host",
				body: "At Oundle School, students take turns presenting shows and running the desk at OSCAR Radio. If you missed a friend’s broadcast, you might know who was on air and have no idea what the show was called. I built the station website so you could find an episode either way.",
				galleryAfter: true,
			},
			{
				id: "credits",
				heading: "Who was behind the mic?",
				body: "The same student might host one episode and work as a technician on the next. I attached credits to each episode so both jobs show up on their profile. From there, a listener can pick a recording and play it back.",
			},
			{
				id: "archive",
				heading: "From schedule to archive",
				body: "During a broadcast season, the weekly schedule shows what’s coming up and the live player carries the station feed. Once a recording is available, the episode keeps its original date and credits in the archive. You can find it again by searching for the show or a host.",
			},
		],
		media: [
			{
				view: "closeup",
				src: "/projects/oscar-archive.jpg",
				alt: "OSCAR’s searchable archive with cover art for student radio shows.",
				caption: "Show archive",
			},
			{
				view: "frame",
				src: "/projects/oscar-episode.jpg",
				alt: "Episode page with a Listen button and separate credits for hosts and technicians.",
				caption: "Episode credits",
			},
			{
				view: "frame",
				src: "/projects/oscar-season.jpg",
				alt: "The November broadcast schedule grouped by day.",
				caption: "Season schedule",
			},
			{
				view: "frame",
				src: "/projects/oscar-home.jpg",
				alt: "The station’s red and white home page with the player between broadcasts.",
				caption: "Radio player",
			},
		],
		links: [
			{
				label: "Visit OSCAR Radio",
				href: "https://oscar-radio.org/",
				kind: "web",
			},
			{
				label: "Explore the archive",
				href: "https://oscar-radio.org/explore",
				kind: "web",
			},
		],
	},
	{
		slug: "history-day",
		title: "Massachusetts History Day",
		year: "2026",
		date: "2025 / 2026",
		category: "software",
		featured: true,
		coverImage: "/projects/history-day.svg",
		coverAlt:
			"Map of Massachusetts drawn from the regional boundaries in the History Day dashboard.",
		mark: { seed: "history-day", archetype: "wireglobe" },
		summary:
			"A dashboard for the Massachusetts Historical Society to see which schools take part in History Day each year.",
		callouts: [
			{
				id: "regions",
				label: "Regional map",
				shape: { rect: [396, 157, 248, 232] },
				side: "bottom",
				elbow: [610, 479],
				noteId: "jumbocode",
			},
		],
		context: {
			name: "JumboCode",
			href: "https://jumbocode.org/",
		},
		intro:
			"I led design and worked as a design engineer with JumboCode at Tufts. We built a dashboard that helps the Massachusetts Historical Society see which schools take part in History Day each year.",
		notes: [
			{
				id: "jumbocode",
				heading: "Who takes part in History Day?",
				body: "A whole class might make History Day projects, while only a few students go on to compete. Counting competition entries alone misses much of the programme. Our JumboCode team built a dashboard for the Massachusetts Historical Society to see how many students took part and which schools they came from.",
				galleryAfter: true,
			},
			{
				id: "counts",
				heading: "Two counts for the same year",
				body: "I led design and worked as a design engineer on the dashboard. We put total participation and competition numbers side by side. Staff can choose a year and see both figures alongside the number of projects, teachers and schools.",
			},
			{
				id: "map",
				heading: "From a region to a school",
				body: "I especially enjoyed working on the map with the team. Staff can start with a view of the whole state, filter by year and look up an individual school. They can also export the view as a PDF to share their findings.",
			},
		],
		media: [
			{
				view: "screen",
				src: "/projects/history-day-map.jpg",
				alt: "Regional map of Massachusetts showing project counts with demonstration data.",
				caption: "Regional map / Sample data",
			},
			{
				view: "frame",
				src: "/projects/history-day-dashboard.jpg",
				alt: "History Day overview comparing projects, teachers, students and schools with demonstration data.",
				caption: "Dashboard / Sample data",
			},
		],
		links: [
			{
				label: "View the JumboCode repository",
				href: "https://github.com/JumboCode/mhd",
				kind: "repo",
			},
		],
	},
	{
		slug: "canis",
		title: "CANIS",
		year: "2026",
		date: "November 2026",
		category: "hardware",
		featured: true,
		coverImage: "/projects/canis.png",
		coverAlt:
			"CAD illustration of Spot, the quadruped in our CANIS simulation.",
		mark: { seed: "canis", archetype: "procedural" },
		summary:
			"A simulated Spot that inspects nuclear waste drums and decides when to take a second look.",
		callouts: [
			{
				id: "camera",
				label: "Inspection camera",
				shape: { rect: [299, 271, 74, 108] },
				side: "left",
				elbow: [215, 241],
				noteId: "agentverse",
			},
		],
		context: {
			name: "AgentVerse 2026",
			href: "https://agentverse.uclai.co.uk/",
		},
		intro:
			"At UCL’s AgentVerse 2026 hackathon, we built a simulation where Spot inspects nuclear waste drums. I wrote the override that makes the robot back away when radiation levels rise too high.",
		notes: [
			{
				id: "agentverse",
				heading: "When a shelf hides a drum",
				body: "A robot can finish a patrol through a nuclear waste store without getting a clear view of every drum. A single rack post can hide a patch of rust. For the robotics track at UCL’s AgentVerse hackathon, we built CANIS to decide when a simulated robot dog should go back for another look.",
				galleryAfter: true,
			},
			{
				id: "inspection",
				heading: "A second look",
				body: "We built a warehouse with 420 nuclear waste drums in NVIDIA Isaac Sim. As a simulated Boston Dynamics Spot walked down each aisle, a detector looked for rust and bulges. When the camera couldn’t see enough of a drum, an agent could send Spot to another viewpoint or flag the drum for a person to check.",
			},
			{
				id: "override",
				heading: "When to stop",
				body: "I built an override that took priority over the agent. If simulated radiation levels rose above a fixed limit, Spot stopped the patrol and backed away. The inspection log kept track of which drums still needed a visit.",
			},
		],
		media: [
			{
				view: "frame",
				src: "/projects/canis-inspection.jpg",
				alt: "The simulated camera flags a bulging drum while the inspection log tracks which drums Spot has checked.",
				caption: "CANIS / Inspection run",
			},
			{
				view: "frame",
				src: "/projects/canis-hall.png",
				alt: "Spot standing between rows of drums in the simulated inspection hall.",
				caption: "Isaac Sim / Early inspection hall",
			},
		],
		links: [
			{
				label: "Watch the demo",
				href: "https://youtu.be/LLFSSkq_OsM",
				kind: "video",
			},
			{
				label: "View CANIS on GitHub",
				href: "https://github.com/tika/canis",
				kind: "repo",
			},
		],
	},
	{
		slug: "afterclass",
		title: "Afterclass",
		year: "2026",
		date: "2025 / 2026",
		category: "software",
		coverImage: "/projects/afterclass.svg",
		coverAlt: "A club flyer feeding into the Afterclass event calendar.",
		mark: { seed: "afterclass", archetype: "procedural" },
		summary:
			"An iOS app for finding club meetings, games and other events at Tufts.",
		callouts: [
			{
				id: "flyer",
				label: "Flyer upload",
				shape: { rect: [170, 172, 300, 406] },
				side: "top",
				elbow: [405, 87],
				noteId: "flyers",
			},
		],
		context: { name: "Tufts University", href: "https://www.tufts.edu/" },
		intro:
			"I helped build Afterclass, an iPhone app for finding events at Tufts University. Clubs can turn a flyer into a calendar listing, and students can see what’s happening nearby.",
		notes: [
			{
				id: "flyers",
				heading: "What’s happening after class?",
				body: "At Tufts, I’d check group chats, scroll through Instagram and stop at bulletin boards to find out what was happening on campus. I helped build Afterclass so students could find club meetings and games in the same place.",
				galleryAfter: true,
			},
			{
				id: "upload",
				heading: "From flyer to calendar",
				body: "Clubs already made flyers for Instagram. We let organisers upload that same image to Afterclass. The app pulled out the date, time and location to fill in the event listing, saving them a second round of typing.",
			},
			{
				id: "campus",
				heading: "Finding something nearby",
				body: "The daily calendar brings those listings together with the athletics schedule. Students can also browse the campus map or filter the club directory by interest to find a group to join.",
			},
		],
		media: [
			{
				view: "phone",
				src: "/projects/afterclass-map.webp",
				alt: "Afterclass campus map centred on Tufts University.",
				caption: "Campus map",
			},
			{
				view: "phone",
				src: "/projects/afterclass-clubs.webp",
				alt: "Searchable directory of Tufts student clubs with interest filters.",
				caption: "Club directory",
			},
			{
				view: "phone",
				src: "/projects/afterclass-today.webp",
				alt: "Afterclass Today view with a daily calendar and a link to Discover.",
				caption: "Daily calendar",
			},
		],
		links: [
			{
				label: "View on the App Store",
				href: "https://apps.apple.com/ca/app/afterclass-campus-events/id6758964364",
				kind: "web",
			},
			{
				label: "View the public archive",
				href: "https://github.com/tika/afterclass-pub",
				kind: "repo",
			},
		],
	},
];

export const FEATURED_PROJECTS = PROJECTS.filter((p) => p.featured);

export function getProjectBySlug(slug: string): Project | undefined {
	return PROJECTS.find((p) => p.slug === slug);
}
