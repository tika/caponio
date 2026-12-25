import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface FrameShellProps {
	children: ReactNode;
	topBar?: ReactNode;
	lockedViewport?: boolean;
	wide?: boolean;
}

/**
 * Clean, borderless #002FFF electric blueprint shell for interior pages.
 */
export function FrameShell({
	children,
	topBar,
	wide = false,
}: FrameShellProps) {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const isAbout = pathname === "/about";

	return (
		<div className="relative min-h-dvh blue-ground text-white">
			<div
				aria-hidden="true"
				className="film-grain pointer-events-none fixed inset-0 z-50 opacity-[0.06] mix-blend-overlay"
			/>

			<div
				className={[
					"mx-auto flex flex-col min-h-dvh",
					wide
						? "w-full px-5 py-8 sm:p-10 lg:p-12"
						: "max-w-5xl px-5 sm:px-10 py-6 sm:py-12",
				].join(" ")}
			>
				<header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 pb-8 sm:pb-12">
					<Link
						to="/"
						className="inline-flex items-center group"
						aria-label="Tika Capon home"
					>
						<span className="font-display text-xl sm:text-3xl font-bold tracking-[-0.03em] text-white leading-none">
							Tika Capon
						</span>
					</Link>

					<div className="flex items-center gap-6">
						{topBar}
						<nav
							aria-label="Primary"
							className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm"
						>
							<Link
								to="/about"
								className={
									isAbout
										? "inline-flex items-center min-h-10 sm:min-h-7 px-1 text-white underline underline-offset-4"
										: "inline-flex items-center min-h-10 sm:min-h-7 px-1 text-white/80 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
								}
							>
								About
							</Link>
							<a
								href="https://x.com/iocapon"
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center min-h-10 sm:min-h-7 px-1 text-white/80 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
							>
								X
							</a>
							<a
								href="https://github.com/tika"
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center min-h-10 sm:min-h-7 px-1 text-white/80 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
							>
								GitHub
							</a>
							<a
								href="mailto:tika@capon.io"
								className="inline-flex items-center min-h-10 sm:min-h-7 px-1 text-white/80 hover:text-white hover:underline underline-offset-4 transition-colors duration-150"
							>
								Email
							</a>
						</nav>
					</div>
				</header>

				<main id="main-content" tabIndex={-1} className="flex-1 min-w-0">
					{children}
				</main>
			</div>
		</div>
	);
}
