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
	status?: string;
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
		slug: "posefit",
		title: "PoseFit v2",
		year: "2026",
		date: "November 2026",
		category: "hardware",
		featured: true,
		coverImage: "/projects/posefit.png",
		coverAlt:
			"CAD illustration of a UR12e six-axis arm with parallel gripper aligning an M16 bolt over a precision fixture plate.",
		mark: { seed: "posefit-v2", archetype: "kinetic" },
		summary:
			"Sub-millimeter 6-DoF bolt and nut manipulation on a UR12e using CAD silhouette pose fitting and Jacobian IK.",
		context: {
			name: "Reality Check 2026",
			href: "https://github.com/tika/realitycheck",
		},
		intro:
			"Built for Reality Check 2026 on a UR12e. We already had CAD models for the bolts and fixture, so we fit 3D silhouettes to wrist-camera images instead of training a VLA, placing 9th at 91.32 with zero safety stops.",
		callouts: [
			{
				id: "wrist-cam",
				label: "Eye-in-hand RGB",
				shape: { rect: [640, 290, 140, 110] },
				side: "right",
				elbow: [850, 280],
				noteId: "perception",
			},
			{
				id: "bolt-fit",
				label: "0.20 mm CAD fit",
				shape: { rect: [620, 460, 165, 130] },
				side: "bottom",
				elbow: [770, 635],
				noteId: "why-no-vla",
			},
		],
		notes: [
			{
				id: "why-no-vla",
				heading: "Fitting CAD instead of training a VLA",
				body: "Full credit meant landing an M16 bolt within 0.75 mm of its bore and an M30 nut within 0.875 mm of its pocket while staying under strict speed and force limits. At that tolerance, one small miss from a learned policy wipes out the run. We already had exact CAD meshes for every fastener, so fitting their silhouettes to wrist-camera masks reached 0.20 mm average accuracy without collecting teleop demonstrations, and any failed grasp could be replayed in MuJoCo in a second.",
				galleryAfter: true,
			},
			{
				id: "perception",
				heading: "Keeping vision on the wrist",
				body: "External tripod cameras drift between simulation and the real cell, while a camera bolted to the flange moves through exact forward kinematics. Keeping all 3D pose estimation eye-in-hand eliminated external calibration altogether. Pairing a trained segmentation model with simple color filtering kept metallic glare from breaking the survey.",
			},
			{
				id: "evals",
				heading: "Simpler skills beat clever patches",
				body: "We gated every change on paired A/B simulation suites with safety stops enabled, and the biggest jumps came from watching failure videos directly. Tipping on-edge nuts flat on the tray instead of flipping them midair added nearly seven points on its own, and catching a wrist-unwind sign bug wiped out our last protective stop. Anything that looked right on paper but hurt real runs got cut.",
			},
		],
		media: [
			{
				view: "frame",
				src: "/projects/posefit-exec.mp4",
				alt: "UR12e running PoseFit v2 observation-only runs: picking and seating M16 and M24 bolts and hex nuts into the RealityCheck fixture with live wrist camera inset.",
				caption: "PoseFit v2 / Autonomous bolt and nut insertion (obs-only)",
			},
			{
				view: "frame",
				src: "/projects/posefit-step3_posefit.jpg",
				alt: "Sub-millimeter 6-DoF CAD silhouette pose fit with XYZ axes overlaid on fasteners and fixture.",
				caption: "Step 03 / 3D CAD silhouette pose fit",
			},
			{
				view: "frame",
				src: "/projects/posefit-step1_survey.jpg",
				alt: "Eye-in-hand wrist RGB survey frame captured with exact forward-kinematics pose.",
				caption: "Step 01 / Eye-in-hand RGB survey",
			},
			{
				view: "frame",
				src: "/projects/posefit-step2_yolo.jpg",
				alt: "YOLO11s-seg instance segmentation masks separating fixture, bolts, and nuts.",
				caption: "Step 02 / YOLO11s-seg masks",
			},
		],
		links: [
			{
				label: "View repository on GitHub",
				href: "https://github.com/tika/realitycheck",
				kind: "repo",
			},
			{
				label: "Read the technical one-pager (PDF)",
				href: "/projects/posefit-v2-onepager.pdf",
				kind: "pdf",
			},
			{
				label: "Trained YOLO11s-seg weights",
				href: "https://huggingface.co/keanucz/realitycheck-tika-v2-policy",
				kind: "web",
			},
		],
	},
	{
		slug: "am200",
		title: "AM200 Hybrid Arm",
		year: "2026",
		date: "December 2026",
		status: "In progress",
		category: "hardware",
		featured: true,
		coverImage: "/projects/am200.png",
		coverAlt:
			"CAD illustration of the 7-DOF AM200 Hybrid robotic arm with hybrid yaw fork, planar links, and wrist camera.",
		mark: { seed: "am200-hybrid", archetype: "orbital" },
		summary:
			"A 6-DOF robotic arm forked from AM-ARM200 for mixed Feetech servos and controlled with dual-camera MuJoCo IK.",
		context: {
			name: "AM-ARM200",
			href: "https://github.com/liyiteng/lerobot_alohamini/blob/main/docs/alohamini/am-arm200.md",
		},
		intro:
			"A mechanical and software fork of AM-ARM200 re-engineered around mixed Feetech servos on my desk and driven closed-loop by dual-camera MuJoCo IK.",
		callouts: [
			{
				id: "hybrid-fork",
				label: "Hybrid yaw fork",
				shape: { rect: [600, 440, 155, 145] },
				side: "right",
				elbow: [825, 495],
				noteId: "hybrid-adaptation",
			},
			{
				id: "wrist-cam",
				label: "Wrist camera",
				shape: { rect: [310, 215, 130, 115] },
				side: "left",
				elbow: [200, 200],
				noteId: "visual-servoing",
			},
		],
		notes: [
			{
				id: "hybrid-adaptation",
				heading: "Reworking the base for mixed servos",
				body: "The upstream AM-ARM200 expects a heavier base actuator than the motors I had on hand. Only two parts actually depended on it: the base mount and the yaw fork. Redesigning those two components let the arm run an STS3215 at the base beneath 12 V STS3095 shoulder and elbow joints while keeping the rest of the kinematics intact.",
				galleryAfter: true,
			},
			{
				id: "visual-servoing",
				heading: "Two cameras turn 3D placement into 2D alignment",
				body: "Threading a thin wire bauble hook onto a Christmas tree branch is almost impossible from a single wrist camera, which hides depth. Pairing the wrist feed with a fixed camera at 90 degrees to the side split the task cleanly: forward and vertical on the side view, left and right on the wrist. Guided by MuJoCo inverse kinematics behind hard torque and workspace limits, an agent hung the bauble cleanly twice in a row on its own.",
			},
		],
		media: [
			{
				view: "frame",
				src: "/projects/am200-bauble.mp4",
				alt: "20-second edited timelapse of the AM200 arm autonomously hanging a silver bauble on a Christmas tree branch.",
				caption: "AM200 / Autonomous dual-camera bauble placement",
			},
			{
				view: "frame",
				src: "/projects/am200-cad.jpg",
				alt: "Matte-black and safety-orange SolidCraft CAD assembly of the AM200 Hybrid arm.",
				caption: "SolidCraft / Hybrid J1-J2 assembly",
			},
		],
		links: [
			{
				label: "Upstream AM-ARM200 reference",
				href: "https://github.com/liyiteng/lerobot_alohamini/blob/main/docs/alohamini/am-arm200.md",
				kind: "cad",
			},
			{
				label: "Watch the X thread",
				href: "https://x.com/iocapon/status/2136203870695047586?s=20",
				kind: "video",
			},
		],
	},
	{
		slug: "cable-robot",
		title: "Desk Cable Robot",
		year: "2026",
		date: "December 2026",
		status: "In progress",
		category: "hardware",
		featured: true,
		coverImage: "/projects/cable-robot.png",
		coverAlt:
			"CAD illustration of the four-line Stringman desk cable robot with twin winch drums on parallel 2020 V-slot rails.",
		mark: { seed: "cable-robot", archetype: "triskelion" },
		summary:
			"A four-line desk cable robot driven from two diagonally opposite powered rails to keep the workspace clear.",
		context: {
			name: "Stringman",
			href: "https://neufangled.com/stringman",
		},
		intro:
			"A four-line desk cable robot inspired by Stringman. Two diagonally opposite powered rails drive all four braided lines across a two-meter desk, keeping the workspace completely clear.",
		callouts: [
			{
				id: "winch-drums",
				label: "Winch drums",
				shape: { rect: [245, 225, 165, 130] },
				side: "left",
				elbow: [165, 195],
				noteId: "tolerances",
			},
			{
				id: "payload-lines",
				label: "4 braided lines",
				shape: { rect: [520, 340, 170, 145] },
				side: "bottom",
				elbow: [660, 560],
				noteId: "layout",
			},
		],
		notes: [
			{
				id: "layout",
				heading: "Four lines from two identical rails",
				body: "Moving an object across a plane with tension-only cables takes at least three lines, and four keeps stiffness even across the desk. Rather than wiring motors to all four corners, each aluminum rail carries two drums at one end: one feeds the near corner, and the second runs down the rail to a passive swivel at the far end. Rotating the second rail 180 degrees puts the powered corners diagonally opposite and leaves the tabletop unobstructed.",
				galleryAfter: true,
			},
			{
				id: "tolerances",
				heading: "Keeping the line on one clean layer",
				body: "If braided line stacks onto a second layer on a winch drum, the effective radius jumps and position accuracy drifts. The drums are sized so the entire 2.1 m desk diagonal winds onto a single layer with room to spare, feeding out through swivelling grooved-bearing eyelets that track the cable angle smoothly without chafing.",
			},
			{
				id: "validation",
				heading: "Keeping every cable taut in motion",
				body: "The printed winch drums are assembled on four STS3215 servos with serial firmware running and all clearances verified in CAD and MuJoCo. Next is stringing the braided line, closing multi-turn homing, and implementing real-time positive tension distribution following Mikelsons et al. (ICRA 2008) so fast moves never let a line go slack.",
			},
		],
		media: [
			{
				view: "frame",
				src: "/projects/cable-drums.jpg",
				alt: "Four 3D-printed white winch drums bolted with M3 socket screws onto four Feetech STS3215 servos on the bench.",
				caption: "Winch drums / Four servo-driven spools",
			},
			{
				view: "frame",
				src: "/projects/cable-routing.svg",
				alt: "Top-down technical schematic of the 1,940 by 600 mm four-line Stringman cable routing with two powered and two passive eyelets.",
				caption: "Routing / Four-line workspace plan",
			},
			{
				view: "frame",
				src: "/projects/cable-kit.jpg",
				alt: "Black 2020 V-slot extrusions, boxed Feetech servos, fasteners, and breadboard laid out for frame assembly.",
				caption: "Frame kit / Extrusions, servos, and hardware",
			},
		],
		links: [
			{
				label: "Stringman kinematic reference",
				href: "https://neufangled.com/stringman",
				kind: "web",
			},
			{
				label: "Mikelsons et al. / Cable force distribution (ICRA 2008)",
				href: "https://doi.org/10.1109/ROBOT.2008.4543805",
				kind: "pdf",
			},
		],
	},
	{
		slug: "opendose",
		title: "OpenDose",
		year: "2026",
		date: "December 2026",
		status: "In progress",
		category: "hardware",
		featured: true,
		coverImage: "/projects/opendose.png",
		coverAlt:
			"Quarter-cutaway CAD model of the OpenDose screwless bayonet pill singulator showing the internal 8-pocket finned wheel.",
		mark: { seed: "opendose-rx", archetype: "rotary" },
		summary:
			"A six-hopper bulk pill dispenser driven by two motors and a sliding dog clutch, built around a screwless bayonet singulator.",
		context: {
			name: "UCL MECH0016",
			href: "https://www.ucl.ac.uk/",
		},
		intro:
			"Built for UCL MECH0016 to dispense a week of medication from six bulk hoppers using only two motors and a sliding dog clutch, eliminating manual pre-sorting.",
		callouts: [
			{
				id: "singulator-wheel",
				label: "8-pocket wheel",
				shape: { rect: [450, 315, 290, 170] },
				side: "left",
				elbow: [280, 360],
				noteId: "clearance-math",
			},
			{
				id: "bayonet-lock",
				label: "Screwless bayonet",
				shape: { rect: [455, 495, 290, 115] },
				side: "right",
				elbow: [825, 535],
				noteId: "screwless-dfm",
			},
		],
		notes: [
			{
				id: "greyboard-failures",
				heading: "Killing bad mechanisms in greyboard",
				body: "Loose pills jam easily in narrow channels. Before touching 3D CAD, we cut four mechanisms out of greyboard and ran real round tablets and oblong caplets through them. An Archimedes screw stood round pills upright and wedged them between flights; a Plinko peg channel let caplets bridge the exit chute. A hooded radial pocket wheel won cleanly once a baffle over the outlet stopped loose pills from bypassing the pockets.",
				galleryAfter: true,
			},
			{
				id: "clearance-math",
				heading: "Why one wheel cannot fit every pill",
				body: "Isolating a single tablet comes down to geometry. The gap under the hood has to be tall enough for one thick tablet plus clearance, yet shorter than two thin ones stacked together, and a pocket wide enough for one large tablet will still swallow two small ones side by side. Making the pocket wheels interchangeable solves both constraints without overcomplicating the mechanism.",
			},
			{
				id: "screwless-dfm",
				heading: "Screwless assembly and fixing friction at the source",
				body: "The singulator locks together without a single screw, support, or drop of glue using a push-twist bayonet ring, so hoppers swap out in seconds. Scaling up to the six-hopper carousel caught a 14.6x torque mistake on paper: dragging the loaded turntable across plastic demanded far more torque than a small stepper could deliver. Moving the carousel onto a proper thrust bearing fixed the friction instead of oversizing the motor.",
			},
		],
		media: [
			{
				view: "frame",
				src: "/projects/opendose-cutaway.mp4",
				alt: "Cutaway CAD animation of the OpenDose hopper, finned agitator cone, translucent hood, bayonet lock, and caplets dropping into the tray.",
				caption: "OpenDose / Cutaway singulator CAD simulation",
			},
			{
				view: "frame",
				src: "/projects/opendose-carousel.jpg",
				alt: "Physical six-hopper greyboard carousel prototype with stacked laser-cut finned cone visible inside the open hopper.",
				caption: "Prototype / Six-hopper greyboard carousel",
			},
			{
				view: "frame",
				src: "/projects/opendose-wheel.jpg",
				alt: "Hand-held 8-slot greyboard rotary wheel testing oblong caplets against the anti-double-drop hood.",
				caption: "Singulation / Rotary pocket wheel trial",
			},
			{
				view: "frame",
				src: "/projects/opendose-screw-fail.jpg",
				alt: "Removed Archimedes screw showing two round tablets flipped upright and wedged tightly between adjacent flights.",
				caption: "Rejected concept / Screw flight wedging",
			},
			{
				view: "frame",
				src: "/projects/opendose-plinko-fail.jpg",
				alt: "Plinko peg channel exit chute jammed by bridged tablets blocking gravity discharge.",
				caption: "Rejected concept / Exit-chute bridging",
			},
		],
		links: [],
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
			"Autonomous quadruped inspection for a 420-drum nuclear waste store in NVIDIA Isaac Sim, with a hard radiation override.",
		callouts: [
			{
				id: "camera",
				label: "Fault detector",
				shape: { rect: [299, 271, 74, 108] },
				side: "left",
				elbow: [215, 241],
				noteId: "agentverse",
			},
			{
				id: "override",
				label: "Safety veto layer",
				shape: { rect: [495, 235, 210, 125] },
				side: "top",
				elbow: [690, 130],
				noteId: "override",
			},
		],
		context: {
			name: "AgentVerse 2026",
			href: "https://agentverse.uclai.co.uk/",
		},
		intro:
			"Built for AgentVerse 2026 in NVIDIA Isaac Sim. Spot patrols a 420-drum nuclear waste store, stepping to a clearer angle whenever a view is blocked, under a hard radiation override I wrote.",
		notes: [
			{
				id: "agentverse",
				heading: "When a rack post hides a drum",
				body: "A robot walking a fixed aisle through a nuclear waste store rarely gets a clean view of every drum. One steel post, overhead glare, or a high shelf can hide rust or a bulging lid, sending a person back into the hall to check. We simulated a 420-drum warehouse in NVIDIA Isaac Sim and trained a fault detector so Spot can tell when its own view is incomplete.",
				galleryAfter: true,
			},
			{
				id: "inspection",
				heading: "Moving for a second look",
				body: "When a drum is partially occluded or ambiguous, Cosmos Reason 2 inspects the camera frame alongside temperature, gamma readings, and the inspection log to decide whether to step to a better viewpoint, re-read a label, or flag it for review. Across 2,000 simulated patrols, active re-inspection resolved 86% of defects on its own, up from 64% on a scripted route.",
			},
			{
				id: "override",
				heading: "Keeping safety below the model",
				body: "A vision-language model is great at deciding whether to take a second look, not at enforcing radiation limits. I wrote a deterministic override sitting below the planner: if simulated gamma dose crosses the limit, it blocks any model action, halts the patrol, backs Spot out of the aisle, and logs every skipped drum as unchecked.",
			},
		],
		media: [
			{
				view: "frame",
				src: "/projects/canis-inspection.jpg",
				alt: "The simulated camera flags a bulging drum while the inspection log tracks which drums Spot has checked.",
				caption: "CANIS / Bulging drum detection and inspection log",
			},
			{
				view: "frame",
				src: "/projects/canis-hall.png",
				alt: "Spot standing between rows of drums in the simulated 420-drum inspection hall.",
				caption: "Isaac Sim / 420-drum nuclear waste warehouse",
			},
			{
				view: "frame",
				src: "/projects/canis-team.jpg",
				alt: "The four-person CANIS team standing in front of the concrete UCL sign.",
				caption: "AgentVerse 2026 / Team at UCL",
			},
		],
		links: [
			{
				label: "View CANIS on GitHub",
				href: "https://github.com/tika/canis",
				kind: "repo",
			},
			{
				label: "Watch the simulation demo",
				href: "https://youtu.be/LLFSSkq_OsM",
				kind: "video",
			},
			{
				label: "Technical overview (PDF)",
				href: "https://levirain.com/documents/canis/technical-overview.pdf",
				kind: "pdf",
			},
			{
				label: "Levi Rain's environment write-up",
				href: "https://levirain.com/canis",
				kind: "web",
			},
		],
	},
	{
		slug: "ear-wearable",
		title: "Ear Ergomechanics",
		year: "2026",
		date: "December 2026",
		category: "hardware",
		featured: true,
		coverImage: "/projects/ear-wearable.png",
		coverAlt:
			"CAD model of the two-part PETG and TPU unilateral ear structure designed for high-G retention.",
		mark: { seed: "ear-ergomechanics", archetype: "starburst" },
		summary:
			"A zero-strap 3D-printed unilateral ear structure built to carry 25 g through live gymnast flips, backed by a custom generative-CAD Ear Design Lab.",
		context: {
			name: "St Giles-in-the-Fields",
			href: "https://github.com/Rohan101010/ear-hackathon",
		},
		intro:
			"Built in a 48-hour hardware sprint at St Giles-in-the-Fields: a zero-strap unilateral ear structure holding 25 g against steady cheek contact through live gymnast flips.",
		callouts: [
			{
				id: "goathorn-anchor",
				label: "PETG ear anchor",
				shape: { rect: [490, 210, 210, 260] },
				side: "right",
				elbow: [780, 260],
				noteId: "materials",
			},
			{
				id: "tpu-leaves",
				label: "Compliant contact arms",
				shape: { rect: [380, 320, 175, 220] },
				side: "left",
				elbow: [245, 410],
				noteId: "design-lab",
			},
		],
		notes: [
			{
				id: "brief",
				heading: "Keeping 25 g on one ear during a flip",
				body: "The brief allowed no headbands or straps: anchor around a single ear, fit different wearers, press steadily against the cheek or temple, carry 25 g, and stay put while a gymnast throws flips. Clamping harder hurts and still peels off under rotation, so the structure packs the mass right against the ear root to keep the moment arm short.",
				galleryAfter: true,
			},
			{
				id: "design-lab",
				heading: "Exploring shapes in batches",
				body: "Hand-modelling one concept at a time in CAD was too slow for a 48-hour sprint. We built a local Ear Design Lab that varied ear geometry, generated batches of candidate mechanisms, scored where each design gripped or floated on a 3D head scan, and pushed the best shapes straight to print.",
			},
			{
				id: "materials",
				heading: "Stiff spine, compliant arms",
				body: "A single-material print has to be stiff enough to carry 25 g without drooping yet flexible enough to flex over the ear without snapping. Early PLA hooks cracked immediately. Splitting the structure into a rigid PETG anchor behind the ear and flexible TPU front arms let both jobs work cleanly together.",
			},
		],
		media: [
			{
				view: "frame",
				src: "/projects/ear-mount.mp4",
				alt: "Short mounting animation of the unilateral ear structure clipping onto a 3D ear model.",
				caption: "Kinematics / Unilateral mounting motion study",
			},
			{
				view: "frame",
				src: "/projects/ear-render.jpg",
				alt: "Studio three-quarter Blender render of the sleek dual-arm unilateral ear structure on a head model.",
				caption: "Industrial design / Dual-arm cheek and temple contact",
			},
			{
				view: "frame",
				src: "/projects/ear-worn.jpg",
				alt: "Live fit test wearing the printed neon-yellow and white unilateral ear structure inside St Giles-in-the-Fields.",
				caption: "Field test / Live unilateral wear test",
			},
			{
				view: "frame",
				src: "/projects/ear-print.jpg",
				alt: "Freshly printed neon-yellow winged ear prototype resting on a textured PEI Bambu build plate.",
				caption: "Fabrication / Printed wing prototype",
			},
			{
				view: "frame",
				src: "/projects/ear-bearing.jpg",
				alt: "Compliant ear-hook prototype with an embedded ball bearing testing mass distribution.",
				caption: "Counterbalance / Bearing mass placement test",
			},
		],
		links: [
			{
				label: "View Ear Design Lab on GitHub",
				href: "https://github.com/Rohan101010/ear-hackathon",
				kind: "repo",
			},
			{
				label: "Built with Rohan",
				href: "https://github.com/Rohan101010",
				kind: "web",
			},
		],
	},
	{
		slug: "oscar-radio",
		title: "OSCAR Radio",
		year: "2023",
		date: "2023",
		category: "software",
		coverImage: "/projects/oscar-radio.svg",
		coverAlt:
			"Blueprint diagram of OSCAR Radio's broadcast desk, transmission waveform, and searchable show archive.",
		mark: { seed: "oscar-radio", archetype: "rotary" },
		summary:
			"The live player, programme schedule and archive for Oundle School's student radio station.",
		context: {
			name: "Oundle School",
			href: "https://www.oundleschool.org.uk/",
		},
		intro:
			"Live player, weekly schedule, and archive for Oundle School's student radio station. Built around people and per-episode credits, so you can find a recording by looking up a friend even if you never knew the show's name.",
		notes: [
			{
				id: "on-air",
				heading: "Searching by the person behind the mic",
				body: "At Oundle School, the same student might present at 7 pm, run the mixing desk at 8 pm, and start a new show next term. If you miss a broadcast, you remember who was on air, not what the programme was called. Linking people to individual episodes by role lets one profile collect every show a student hosted or engineered.",
				galleryAfter: true,
			},
			{
				id: "credits",
				heading: "A directory that stays accurate every September",
				body: "Storing a student's current year group as plain text means the site goes stale every autumn. Instead, the schema stores each person's graduation cohort and derives their current year live against the UK academic calendar, while keeping past broadcast seasons locked to their original dates so old episodes never drift.",
			},
			{
				id: "archive",
				heading: "From live broadcast to permanent archive",
				body: "During a season, the live player tracks what is on air in real time alongside the weekly schedule. Once a show wraps, the recording lands in the permanent archive with its date and credits intact, tested end to end with a local radio simulator so transitions behave the same off air as during a live broadcast.",
			},
		],
		media: [
			{
				view: "closeup",
				src: "/projects/oscar-archive.jpg",
				alt: "OSCAR's searchable archive with cover art for student radio shows.",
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
				alt: "The station's red and white home page with the player between broadcasts.",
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
			"A statewide participation dashboard for the Massachusetts Historical Society, where I led design and worked as a design engineer with JumboCode. Tracks classroom reach alongside contest entries on one interactive map.",
		notes: [
			{
				id: "jumbocode",
				heading: "Counting classrooms as well as competitors",
				body: "A whole class often builds History Day projects even when only a handful of students enter the regional contest. Counting competition entries alone hides most of the programme, and mixing the two corrupts both numbers. We designed the dashboard to keep classroom participation and contest totals visibly paired for every year, region, and school.",
				galleryAfter: true,
			},
			{
				id: "counts",
				heading: "Making sense of years of messy spreadsheets",
				body: "Over a decade of uploads, school names drift: abbreviations change, schools merge, and names like Lincoln Elementary repeat across towns. A guided review flow matches incoming spreadsheets against historic school aliases by town so renamed or merged schools still stitch into one continuous history.",
			},
			{
				id: "map",
				heading: "From a statewide map down to one school",
				body: "Tables are great for looking up one school, while a map makes regional gaps obvious at a glance. Built from Massachusetts regional boundaries and school coordinates, the map lets staff filter by year, drill into any school profile, and export the current view straight to PDF for board and grant reports.",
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
		slug: "afterclass",
		title: "Afterclass",
		year: "2026",
		date: "2025 / 2026",
		category: "software",
		coverImage: "/projects/afterclass.svg",
		coverAlt:
			"Campus blueprint map with proximity rings and live event beacons around the quad.",
		mark: { seed: "afterclass", archetype: "procedural" },
		summary:
			"An iOS app for finding club meetings, games and other events at Tufts.",
		callouts: [
			{
				id: "campus-radar",
				label: "Nearby events",
				shape: { rect: [490, 290, 220, 210] },
				side: "top",
				elbow: [640, 115],
				noteId: "campus",
			},
		],
		context: { name: "Tufts University", href: "https://www.tufts.edu/" },
		intro:
			"An iPhone app I helped build for Tufts University students to see what is happening on campus tonight. Clubs upload the flyers they already make for Instagram, and students browse nearby events on a map and daily feed.",
		notes: [
			{
				id: "flyers",
				heading: "Finding something to do after class",
				body: "On most evenings at Tufts, there are club talks, pickup games, rehearsals, and screenings five minutes away, yet finding them means digging through group chats, Instagram stories, and hallway flyers. Campus event apps usually go empty for one simple reason: student clubs already put effort into making a poster and refuse to type the same details a second time into a form.",
				galleryAfter: true,
			},
			{
				id: "upload",
				heading: "Turning Instagram flyers into listings",
				body: "We let organisers drop in the exact flyer they already made. The app reads the title, time, campus location, and tags straight off the image to create a live listing. That removes the extra work that normally stalls campus feeds.",
			},
			{
				id: "campus",
				heading: "A campus map instead of a noisy feed",
				body: "Club listings sit alongside the varsity athletics schedule on a live campus map and a ranked daily feed tailored to a student's interests, so finding something worth walking to between lectures takes seconds.",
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

export function projectSketchSrc(project: Project): string | undefined {
	return project.category === "hardware"
		? `/projects/sketches/${project.slug}.webp`
		: undefined;
}

export function getProjectBySlug(slug: string): Project | undefined {
	return PROJECTS.find((p) => p.slug === slug);
}
