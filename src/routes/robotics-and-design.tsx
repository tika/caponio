import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { ChromeAutonomy } from "@/components/ChromeAutonomy";
import { FrameShell } from "@/components/FrameShell";

export const Route = createFileRoute("/robotics-and-design")({
	head: () => ({
		meta: [
			{ title: "Robotics & Design / Tika Capon" },
			{ property: "og:title", content: "Robotics & Design / Tika Capon" },
		],
	}),
	component: RoboticsAndDesignPage,
});

const COURSE_FACTS = [
	{ label: "Duration", value: "4 years (ongoing)" },
	{ label: "Study mode", value: "Full-time · Studio & Machine Shop" },
	{ label: "Award", value: "MEng (Self-Directed)" },
	{ label: "Location", value: "London / Boston" },
	{ label: "Entry", value: "Remove complexity first" },
];

const MODULES = [
	{
		code: "RD101",
		term: "Year 1",
		title: "Remove complexity first",
		summary:
			"Every extra part, bracket, sensor, or abstraction layer adds mass, failure modes, and visual noise. Good mechanisms and good interfaces share the same discipline: strip everything back until only the essential geometry remains.",
	},
	{
		code: "RD204",
		term: "Year 2",
		title: "Form follows kinematics",
		summary:
			"The most honest hardware doesn't hide how it works behind decorative plastic. When the kinematics, thermal paths, and structural load paths are engineered cleanly, the object earns its aesthetic directly from its physics.",
	},
	{
		code: "RD308",
		term: "Year 3",
		title: "Software and atoms in the same loop",
		summary:
			"Modern physical products are shaped equally by control loops, tooling, CAD iteration speed, and manufacturing constraints. Working across both sides compresses the distance between an idea and a working physical object.",
	},
	{
		code: "RD499",
		term: "Year 4",
		title: "Capstone: Autonomous Physical Systems",
		summary:
			"End-to-end mechanical architecture, actuator sizing, tolerance stacks, and embedded/agentic control — shipping real hardware from blank CAD sketch to bench prototype.",
	},
];

function RoboticsAndDesignPage() {
	return (
		<FrameShell>
			<article className="pb-16 max-w-3xl">
				<Link
					to="/"
					className="inline-flex items-center gap-2 min-h-10 sm:min-h-7 text-xs text-white/80 hover:text-white transition-colors duration-150"
				>
					<ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
					<span>Back</span>
				</Link>

				<header className="mt-8 sm:mt-10 flex flex-col gap-5">
					<div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 min-w-0">
						<ChromeAutonomy width={88} height={60} />
						<h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] leading-[1.04] max-w-[72%] sm:max-w-none [text-wrap:balance]">
							Robotics &amp; Design
						</h1>
					</div>

					{/* College prospectus key-facts strip */}
					<dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 py-5 border-y border-white/20">
						{COURSE_FACTS.map((fact) => (
							<div key={fact.label} className="flex flex-col gap-1 min-w-0">
								<dt className="text-xs text-white/75">{fact.label}</dt>
								<dd className="text-xs sm:text-sm font-medium text-white [overflow-wrap:anywhere]">
									{fact.value}
								</dd>
							</div>
						))}
					</dl>
				</header>

				<div className="mt-10 flex flex-col gap-6 text-sm sm:text-[15px] leading-[1.75] text-white/85 [text-wrap:pretty]">
					<p>
						Most robotics looks like an exposed breadboard strapped to an
						extrusion frame. Most industrial design stops at the outer shell and
						treats the mechanism inside as someone else&apos;s problem.
					</p>

					<p>
						<span className="text-white font-medium">
							Robotics &amp; Design
						</span>{" "}
						treats mechanical engineering, actuation, software, and industrial
						form as one coupled curriculum — where linkage geometry, fastener
						placement, tolerance stack, and human interaction are decided
						together rather than handed off across departments.
					</p>

					<section className="pt-6 border-t border-white/20 flex flex-col gap-6">
						<div className="flex items-baseline justify-between gap-4">
							<h2 className="text-xs text-white/70">Core modules</h2>
							<span className="text-xs text-white/55 tabular-nums">
								4 compulsory · 0 fluff
							</span>
						</div>

						<div className="flex flex-col divide-y divide-white/15">
							{MODULES.map((mod) => (
								<div
									key={mod.code}
									className="py-5 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-[120px_minmax(0,1fr)] gap-2 sm:gap-6 items-baseline"
								>
									<div className="flex sm:flex-col items-baseline gap-3 sm:gap-0.5 text-xs tabular-nums">
										<span className="font-semibold text-white">{mod.code}</span>
										<span className="text-white/60">{mod.term}</span>
									</div>
									<div className="flex flex-col gap-2 min-w-0">
										<h3 className="text-sm font-semibold text-white">
											{mod.title}
										</h3>
										<p className="text-sm leading-[1.7] text-white/75">
											{mod.summary}
										</p>
									</div>
								</div>
							))}
						</div>
					</section>
				</div>
			</article>
		</FrameShell>
	);
}
