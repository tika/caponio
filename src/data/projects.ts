import type { Y2kArchetype } from "@/components/Y2kMark";

export type ProjectCategory = "hardware" | "software";

export type ProjectLinkKind = "web" | "pdf" | "video" | "cad" | "repo";

export interface ProjectLink {
	label: string;
	href: string;
	kind: ProjectLinkKind;
}

export interface ProjectMedia {
	type: "image" | "video";
	src: string;
	alt: string;
	caption?: string;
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
	coverImage: string;
	mark: {
		seed: string;
		archetype?: Y2kArchetype;
	};
	callouts?: ProjectCallout[];
	media?: ProjectMedia[];
	notes: ProjectNote[];
	links: ProjectLink[];
}

export const PROJECTS: Project[] = [
	{
		slug: "opendose",
		title: "OpenDose",
		year: "2026",
		date: "March 2026",
		category: "hardware",
		featured: true,
		coverImage: "/projects/opendose-y2k.png",
		mark: { seed: "opendose", archetype: "rotary" },
		summary:
			"Rotary indexing pill dispenser with radial dosing wells, captive central fastener, and tool-free refill geometry.",
		callouts: [
			{
				id: "flange",
				label: "Captive flange",
				shape: { ellipse: [598, 332, 196, 112] },
				side: "left",
				noteId: "serviceable-enclosure",
			},
			{
				id: "housing",
				label: "Knurled chassis",
				shape: {
					path: "M 402,342 A 196,112 0 0 0 794,342 L 794,458 A 196,112 0 0 1 402,458 Z",
					anchor: [502, 502],
				},
				side: "left",
				elbow: [298, 560],
				noteId: "serviceable-enclosure",
			},
			{
				id: "track",
				label: "Dosing channel",
				shape: { ellipse: [600, 332, 136, 78] },
				side: "left",
				elbow: [300, 182],
				noteId: "tactile-indexing",
			},
			{
				id: "rotor",
				label: "Central rotor",
				shape: {
					path: "M 548,295 C 548,274 590,264 620,264 C 668,264 686,282 686,304 C 686,326 668,342 652,344 L 652,374 C 652,390 600,394 600,374 L 600,350 C 570,352 544,344 544,332 L 544,348 C 544,362 490,362 490,342 L 490,310 C 490,290 526,288 548,295 Z",
					anchor: [614, 298],
				},
				side: "right",
				elbow: [768, 172],
				noteId: "tactile-indexing",
			},
			{
				id: "barbs",
				label: "Port manifold",
				shape: {
					path: "M 758,334 L 898,412 L 888,430 L 748,352 Z",
					anchor: [824, 382],
				},
				side: "right",
				elbow: [942, 304],
			},
		],
		notes: [
			{
				heading: "Tactile Indexing",
				body: "Each dosing well is chamfered to guide pills cleanly into the drop chute while radial ribs stiffen the thin-walled wheel without adding rotational inertia.",
			},
			{
				heading: "Serviceable Enclosure",
				body: "A single coin-slotted central fastener locks the carousel onto the drive shaft, letting the entire tray lift out for cleaning and refilling in seconds.",
			},
		],
		links: [
			{
				label: "Assembly drawing",
				href: "https://capon.io/projects/opendose",
				kind: "pdf",
			},
			{
				label: "Bench test clip",
				href: "https://x.com/iocapon",
				kind: "video",
			},
			{
				label: "STEP assembly",
				href: "https://github.com/tika",
				kind: "cad",
			},
		],
	},
	{
		slug: "jumping-robot",
		title: "Jumping Robot",
		year: "2026",
		date: "February 2026",
		category: "hardware",
		featured: true,
		coverImage: "/projects/jumping-robot-y2k.png",
		mark: { seed: "jumping-robot-v1", archetype: "kinetic" },
		summary:
			"Spring-loaded articulated leg linkage combining rolling locomotion with high-impulse vertical jumping and compliant landing.",
		callouts: [
			{
				id: "actuator",
				label: "Actuator head",
				shape: {
					path: "M 524,186 A 76,44 0 1 1 676,186 L 676,244 A 76,44 0 0 1 524,244 Z",
					anchor: [638, 184],
				},
				side: "right",
				elbow: [786, 144],
			},
			{
				id: "spring",
				label: "Helical spring",
				shape: {
					path: "M 564,268 C 564,254 636,254 636,268 L 636,512 C 636,526 564,526 564,512 Z",
					anchor: [626, 392],
				},
				side: "right",
				elbow: [806, 344],
				noteId: "elastic-energy-storage",
			},
			{
				id: "linkage",
				label: "Four-bar linkage",
				shape: {
					path: "M 548,220 L 456,296 C 434,310 436,338 460,342 L 560,536 L 578,526 L 478,326 L 562,238 Z",
					anchor: [462, 316],
				},
				side: "left",
				elbow: [288, 250],
				noteId: "elastic-energy-storage",
			},
			{
				id: "knee",
				label: "Trailing knee",
				shape: {
					path: "M 642,272 L 758,464 C 774,484 756,512 732,504 L 642,566 L 630,548 L 724,482 L 626,284 Z",
					anchor: [738, 480],
				},
				side: "right",
				elbow: [876, 466],
				noteId: "field-repairable-pivots",
			},
			{
				id: "foot",
				label: "Compliant foot",
				shape: { ellipse: [600, 588, 96, 54] },
				side: "left",
				elbow: [338, 606],
			},
		],
		notes: [
			{
				heading: "Elastic Energy Storage",
				body: "The linkage geometry amplifies spring compression near full crouch while keeping the wheel axle vertically aligned during takeoff and touchdown.",
			},
			{
				heading: "Field-Repairable Pivots",
				body: "All joints use standardized socket-head shoulder hardware with recessed nut pockets so damaged links swap out on the bench with a single hex key.",
			},
		],
		links: [
			{
				label: "High-speed jump test",
				href: "https://x.com/iocapon",
				kind: "video",
			},
			{
				label: "Linkage & spring analysis",
				href: "https://capon.io/projects/jumping-robot",
				kind: "pdf",
			},
			{
				label: "Firmware & CAD repo",
				href: "https://github.com/tika",
				kind: "repo",
			},
		],
	},
	{
		slug: "ear-cuff",
		title: "Ear Cuff",
		year: "2026",
		date: "January 2026",
		category: "hardware",
		featured: true,
		coverImage: "/projects/ear-cuff-y2k.png",
		mark: { seed: "ear-cuff-orbital", archetype: "orbital" },
		summary:
			"Sculptural metallic wearable exploring continuous variable-radius surfacing, anatomical retention, and mirror-finished cast geometry.",
		callouts: [
			{
				id: "crest",
				label: "Dorsal crest",
				shape: {
					path: "M 522,422 C 600,446 700,446 730,414 C 748,392 736,368 712,356 L 766,326 C 824,358 844,418 814,468 C 778,522 652,534 510,492 Z",
					anchor: [744, 434],
				},
				side: "right",
				elbow: [894, 386],
				noteId: "curvature-specular-flow",
			},
			{
				id: "bridge",
				label: "Helix return",
				shape: {
					path: "M 596,314 C 604,284 636,282 678,292 C 724,304 760,322 778,348 L 726,374 C 708,354 676,342 630,338 C 602,336 592,328 596,314 Z",
					anchor: [648, 314],
				},
				side: "right",
				elbow: [824, 214],
				noteId: "curvature-specular-flow",
			},
			{
				id: "mesh",
				label: "Acoustic mesh",
				shape: { ellipse: [458, 420, 34, 34] },
				side: "left",
				elbow: [274, 488],
			},
			{
				id: "tip",
				label: "Retention tip",
				shape: { ellipse: [426, 368, 36, 28] },
				side: "left",
				elbow: [260, 258],
				noteId: "non-piercing-ergonomics",
			},
		],
		notes: [
			{
				heading: "Curvature & Specular Flow",
				body: "Sculpted with uninterrupted G3 surface transitions so light runs cleanly from the thick dorsal crest down to the razor-tapered inner tip.",
			},
			{
				heading: "Non-Piercing Ergonomics",
				body: "Calibrated across multiple ear-scan profiles so the cuff seats securely with distributed contact pressure and zero pinching.",
			},
		],
		links: [
			{
				label: "Fit study & scan notes",
				href: "https://capon.io/projects/ear-cuff",
				kind: "pdf",
			},
			{
				label: "Turntable render",
				href: "https://x.com/iocapon",
				kind: "video",
			},
			{
				label: "Casting mesh",
				href: "https://github.com/tika",
				kind: "cad",
			},
		],
	},
	{
		slug: "agent-harness",
		title: "Agent Harness",
		year: "2025",
		date: "November 2025",
		category: "software",
		featured: true,
		coverImage: "/projects/agent-harness-y2k.png",
		mark: { seed: "agent-harness-trace", archetype: "starburst" },
		summary:
			"Durable agent execution runtime built for Interfere’s self-healing software: deterministic resume semantics, bounded fan-out, and investigation timelines.",
		callouts: [
			{
				id: "ingress",
				label: "Orchestrator",
				shape: { rect: [128, 258, 170, 198] },
				side: "top",
				noteId: "deterministic-recovery",
			},
			{
				id: "workers",
				label: "Worker lanes",
				shape: { rect: [400, 152, 514, 412] },
				side: "top",
				noteId: "bounded-fan-out",
			},
			{
				id: "timeline",
				label: "Checkpoint log",
				shape: { rect: [126, 580, 944, 34] },
				side: "bottom",
				noteId: "deterministic-recovery",
			},
			{
				id: "verifier",
				label: "Merge verifier",
				shape: { rect: [996, 286, 86, 146] },
				side: "top",
				noteId: "bounded-fan-out",
			},
		],
		notes: [
			{
				heading: "Deterministic Recovery",
				body: "Every tool call and model step checkpoints into an append-only timeline, allowing interrupted investigations to resume cleanly without duplicating side effects.",
			},
			{
				heading: "Bounded Fan-Out",
				body: "Parallel hypothesis branches run under strict token, latency, and depth budgets so production incident triage stays fast and predictable.",
			},
		],
		links: [
			{
				label: "Interfere",
				href: "https://interfere.com",
				kind: "web",
			},
			{
				label: "Architecture overview",
				href: "https://interfere.com",
				kind: "pdf",
			},
		],
	},
	{
		slug: "haptic-rotary-dial",
		title: "Haptic Rotary Dial",
		year: "2025",
		date: "September 2025",
		category: "hardware",
		coverImage: "/projects/tactile-dial-y2k.png",
		mark: { seed: "haptic-dial-bldc", archetype: "rotary" },
		summary:
			"Brushless field-oriented desktop controller with software-defined magnetic detents, machined knurled cap, and 14-bit optical encoder.",
		notes: [
			{
				heading: "Programmable Detents",
				body: "Closed-loop FOC torque control renders crisp mechanical clicks, hard end-stops, and spring return profiles in firmware with zero physical ratchet wear.",
			},
			{
				heading: "Machined Ergonomics",
				body: "Turned 6061 aluminum housing with low-profile knurling and a recessed finger dimple weighted to glide effortlessly under one finger.",
			},
		],
		links: [
			{
				label: "Detent feel demo",
				href: "https://x.com/iocapon",
				kind: "video",
			},
			{
				label: "Schematic & BOM",
				href: "https://github.com/tika",
				kind: "pdf",
			},
			{
				label: "Firmware repository",
				href: "https://github.com/tika",
				kind: "repo",
			},
		],
	},
	{
		slug: "tendon-gripper",
		title: "Tendon Gripper",
		year: "2025",
		date: "June 2025",
		category: "hardware",
		coverImage: "/projects/tendon-gripper-y2k.png",
		mark: { seed: "tendon-gripper-flex", archetype: "triskelion" },
		summary:
			"Underactuated three-finger cable-driven end-effector using living flexure hinges for self-centering grasp compliance.",
		notes: [
			{
				heading: "Single-Actuator Compliance",
				body: "A differential pulley tree equalizes tendon tension across all three fingers so irregular objects wrap evenly without force-torque sensors.",
			},
			{
				heading: "Zero-Backlash Flexures",
				body: "Monolithic nylon-12 flexure joints eliminate pin slop and let the fingers survive accidental table collisions cleanly.",
			},
		],
		links: [
			{
				label: "Grasp compliance reel",
				href: "https://x.com/iocapon",
				kind: "video",
			},
			{
				label: "Flexure fatigue report",
				href: "https://capon.io/projects/tendon-gripper",
				kind: "pdf",
			},
			{
				label: "CAD files",
				href: "https://github.com/tika",
				kind: "cad",
			},
		],
	},
	{
		slug: "imu-telemetry-pod",
		title: "IMU Telemetry Pod",
		year: "2024",
		date: "October 2024",
		category: "hardware",
		coverImage: "/projects/imu-mocap-y2k.png",
		mark: { seed: "imu-pod-9dof", archetype: "orbital" },
		summary:
			"Wireless 9-DOF inertial telemetry node for logging joint angular velocity and impact loads on untethered legged prototypes.",
		notes: [
			{
				heading: "High-Rate Logging",
				body: "Streams 1 kHz synchronized quaternion and accelerometer packets over 2.4 GHz while buffering peak impact transients to onboard flash.",
			},
			{
				heading: "Clip-On Form Factor",
				body: "Low-mass CNC enclosure with four M2.5 mounting bores drops directly onto carbon tubes or 3D-printed linkage arms.",
			},
		],
		links: [
			{
				label: "Hardware design files",
				href: "https://github.com/tika",
				kind: "repo",
			},
			{
				label: "Calibration notes",
				href: "https://capon.io/projects/imu-telemetry-pod",
				kind: "pdf",
			},
		],
	},
	{
		slug: "planar-linkage-solver",
		title: "Planar Linkage Solver",
		year: "2024",
		date: "May 2024",
		category: "software",
		coverImage: "/projects/kinematics-sim-y2k.png",
		mark: { seed: "planar-linkage-ik", archetype: "kinetic" },
		summary:
			"Browser-based kinematic synthesizer for four-bar and six-bar mechanisms with live coupler-curve tracing and transmission-angle bounds.",
		notes: [
			{
				heading: "Instant Geometry Feedback",
				body: "Drag ground pivots or link lengths directly to inspect Grashof classification, dead-center singularities, and foot-trajectory loops at 120 fps.",
			},
			{
				heading: "Direct CAD Export",
				body: "Exports verified link lengths and pivot coordinates straight to DXF sketch planes for immediate laser-cut or CNC prototyping.",
			},
		],
		links: [
			{
				label: "Launch interactive solver",
				href: "https://capon.io/projects/planar-linkage-solver",
				kind: "web",
			},
			{
				label: "Source code",
				href: "https://github.com/tika",
				kind: "repo",
			},
		],
	},
];

export const FEATURED_PROJECTS = PROJECTS.filter((p) => p.featured);

export function getProjectBySlug(slug: string): Project | undefined {
	return PROJECTS.find((p) => p.slug === slug);
}
