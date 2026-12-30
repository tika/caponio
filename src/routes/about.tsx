import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { FrameShell } from "@/components/FrameShell";

export const Route = createFileRoute("/about")({
	head: () => ({
		meta: [
			{ title: "About / Tika Capon" },
			{ property: "og:title", content: "About / Tika Capon" },
		],
	}),
	component: AboutPage,
});

function AboutPage() {
	return (
		<FrameShell>
			<div className="pb-12">
				<Link
					to="/"
					className="inline-flex items-center gap-2 min-h-11 lg:min-h-7 text-xs text-white/80 hover:text-white transition-colors duration-150"
				>
					<ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
					<span>Projects</span>
				</Link>

				<div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-[minmax(220px,300px)_minmax(0,1fr)] gap-8 lg:gap-14 items-start">
					<figure className="order-last lg:order-none w-full max-w-[340px] mx-auto lg:mx-0 lg:max-w-[300px]">
						<img
							src="/portrait.jpg"
							alt="Tika Capon at a robotics build session"
							width={960}
							height={1200}
							className="portrait-photo w-full aspect-[4/5] object-cover block"
							draggable={false}
						/>
					</figure>

					<div className="flex flex-col gap-6 sm:gap-7 max-w-xl min-w-0">
						<h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] leading-[1.04] max-w-[72%] sm:max-w-none [text-wrap:balance]">
							Robotics &amp; Design
						</h1>

						<div className="flex flex-col gap-4 max-w-[60ch] text-sm leading-[1.7] text-white/85 [text-wrap:pretty]">
							<p>
								Mechanical Engineering at UCL (via Tufts University). Open
								hardware work backed by{" "}
								<a
									href="https://variadic.sh"
									target="_blank"
									rel="noopener noreferrer"
									className="underline underline-offset-4 hover:no-underline"
								>
									Variadic
								</a>
								.
							</p>
							<p>
								I built the agent harness behind{" "}
								<a
									href="https://interfere.com"
									target="_blank"
									rel="noopener noreferrer"
									className="company-badge"
								>
									<span
										aria-hidden="true"
										className="company-badge-icon"
										style={{
											maskImage: "url(/companies/interfere.svg)",
											WebkitMaskImage: "url(/companies/interfere.svg)",
										}}
									/>
									<span>Interfere</span>
								</a>
								&apos;s self-healing software. Before that, I worked on AWS
								infrastructure and growth engineering at{" "}
								<a
									href="https://delphi.ai"
									target="_blank"
									rel="noopener noreferrer"
									className="company-badge"
								>
									<span
										aria-hidden="true"
										className="company-badge-icon"
										style={{
											maskImage: "url(/companies/delphi.svg)",
											WebkitMaskImage: "url(/companies/delphi.svg)",
										}}
									/>
									<span>Delphi</span>
								</a>
								.
							</p>
						</div>

						<div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-white/10 text-xs">
							<a
								href="/til"
								className="inline-flex items-center gap-1.5 text-white/65 hover:text-white transition-colors"
							>
								<span>Today I Learned (/til)</span>
								<ArrowUpRight className="w-3.5 h-3.5" />
							</a>
							<a
								href="https://delphi.co/tika"
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1.5 text-white/65 hover:text-white transition-colors"
							>
								<span>Delphi</span>
								<ArrowUpRight className="w-3.5 h-3.5" />
							</a>
							<a
								href="https://www.linkedin.com/in/tikacapon/"
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1.5 text-white/65 hover:text-white transition-colors"
							>
								<span>LinkedIn</span>
								<ArrowUpRight className="w-3.5 h-3.5" />
							</a>
						</div>
					</div>
				</div>
			</div>
		</FrameShell>
	);
}
