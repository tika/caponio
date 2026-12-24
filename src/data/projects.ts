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
	media?: ProjectMedia[];
	notes: Array<{
		heading: string;
		body: string;
	}>;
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
