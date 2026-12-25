import { ErrorBoundary } from "@interfere/react/error-boundary";
import { InterfereProvider } from "@interfere/vite/provider";

import { TanStackDevtools } from "@tanstack/react-devtools";
import {
	createRootRoute,
	HeadContent,
	Link,
	Scripts,
	useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useMetallicLight } from "@/hooks/useMetallicLight";
import {
	isAudioMuted,
	playClick,
	playTick,
	playVaultOpen,
	setAudioMuted,
	unlockAudio,
} from "@/lib/audio";
import appCss from "../styles.css?url";

const ProjectSnake = lazy(() => import("@/components/ProjectSnake"));

const SNAKE_CODE = [
	"ArrowUp",
	"ArrowUp",
	"ArrowDown",
	"ArrowDown",
	"ArrowLeft",
	"ArrowRight",
	"ArrowLeft",
	"ArrowRight",
	"b",
	"a",
];

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				name: "theme-color",
				content: "#002FFF",
			},
			{
				title: "Tika Capon",
				description: "Robotics & Design",
			},
			// Open Graph
			{ property: "og:title", content: "Tika Capon" },
			{ property: "og:description", content: "Robotics & Design" },
			{ property: "og:image", content: "/opengraph-image.png" },
			{ property: "og:image:width", content: "2400" },
			{ property: "og:image:height", content: "1260" },
			{ property: "og:type", content: "website" },
			// Twitter Card
			{ name: "twitter:card", content: "summary_large_image" },
			{ name: "twitter:title", content: "Tika Capon" },
			{ name: "twitter:description", content: "Robotics & Design" },
			{ name: "twitter:image", content: "/opengraph-image.png" },
		],
		links: [
			{
				rel: "preload",
				href: "/fonts/IoskeleyMono-Regular.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{
				rel: "preload",
				href: "/fonts/IoskeleyMono-Medium.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{
				rel: "preload",
				href: "/fonts/Redaction35-Bold.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{
				rel: "preload",
				href: "/rd-mark.png",
				as: "image",
			},
			{
				rel: "preload",
				href: "/projects/plates-sprite.webp",
				as: "image",
			},
			{
				rel: "stylesheet",
				href: appCss,
			},
			{
				rel: "manifest",
				href: "/manifest.json",
			},
		],
	}),

	shellComponent: RootDocument,
	notFoundComponent: NotFound,
});

function SadTabIcon({ className = "w-14 h-12" }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 16 13"
			fill="currentColor"
			shapeRendering="crispEdges"
			aria-hidden="true"
			className={className}
		>
			{/* Top-left tab & folded top-right corner */}
			<rect x="1" y="0" width="5" height="1" />
			<rect x="7" y="0" width="4" height="1" />
			<rect x="6" y="1" width="1" height="2" />
			<rect x="11" y="1" width="1" height="2" />
			<rect x="7" y="2" width="8" height="1" />
			{/* Outer frame */}
			<rect x="0" y="1" width="1" height="11" />
			<rect x="15" y="3" width="1" height="9" />
			<rect x="0" y="12" width="16" height="1" />
			{/* Left X eye */}
			<rect x="3" y="5" width="1" height="1" />
			<rect x="5" y="5" width="1" height="1" />
			<rect x="4" y="6" width="1" height="1" />
			<rect x="3" y="7" width="1" height="1" />
			<rect x="5" y="7" width="1" height="1" />
			{/* Right X eye */}
			<rect x="10" y="5" width="1" height="1" />
			<rect x="12" y="5" width="1" height="1" />
			<rect x="11" y="6" width="1" height="1" />
			<rect x="10" y="7" width="1" height="1" />
			<rect x="12" y="7" width="1" height="1" />
			{/* Sad mouth */}
			<rect x="5" y="9" width="5" height="1" />
			<rect x="4" y="10" width="1" height="1" />
			<rect x="10" y="10" width="2" height="1" />
			<rect x="12" y="11" width="1" height="1" />
		</svg>
	);
}

function NotFound() {
	const [freshUrl, setFreshUrl] = useState<string | null>(null);
	const [freshReady, setFreshReady] = useState(false);

	useEffect(() => {
		const controller = new AbortController();
		let active = true;
		fetch("https://api.thecatapi.com/v1/images/search", {
			signal: controller.signal,
		})
			.then((res) => (res.ok ? res.json() : Promise.reject()))
			.then((data: Array<{ url?: string }>) => {
				const url = data?.[0]?.url;
				if (!active || !url) return;
				const img = new Image();
				img.onload = () => {
					if (!active) return;
					setFreshUrl(url);
					setFreshReady(true);
				};
				img.src = url;
			})
			.catch(() => {
				// Keep the instant local /404-cat.jpg fallback
			});
		return () => {
			active = false;
			controller.abort();
		};
	}, []);

	return (
		<div className="min-h-dvh blue-ground text-white flex flex-col items-center justify-center gap-5 px-5 py-12 text-center">
			<figure className="relative w-full max-w-[300px] aspect-[4/3] overflow-hidden">
				<img
					src="/404-cat.jpg"
					alt="Cat"
					width={600}
					height={450}
					fetchPriority="high"
					className="w-full h-full object-cover block grayscale contrast-125 brightness-95 mix-blend-screen"
					draggable={false}
				/>
				{freshUrl && (
					<img
						src={freshUrl}
						alt="Random cat"
						width={600}
						height={450}
						className={`absolute inset-0 w-full h-full object-cover block grayscale contrast-125 brightness-95 mix-blend-screen transition-opacity duration-200 ease-out motion-reduce:transition-none ${
							freshReady ? "opacity-100" : "opacity-0"
						}`}
						draggable={false}
					/>
				)}
			</figure>
			<div className="flex flex-col items-center gap-1.5">
				<h1
					className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-none"
					style={{ transformOrigin: "center center" }}
				>
					404
				</h1>
				<p className="text-xs text-white/75">
					This page doesn&apos;t exist on capon.io.
				</p>
			</div>
			<Link to="/" className="silver-plate px-4 py-2 text-xs font-medium">
				Back to home
			</Link>
		</div>
	);
}

function RouteErrorBoundary({ children }: { children: React.ReactNode }) {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});

	return (
		<ErrorBoundary
			key={pathname}
			onError={(error) => {
				if (import.meta.env.DEV) {
					console.error("[RouteErrorBoundary]", error);
				}
			}}
			fallback={(error, reset) => (
				<div className="min-h-dvh blue-ground text-white flex flex-col items-center justify-center gap-5 p-6 text-center">
					<SadTabIcon className="w-14 h-12 text-white/90" />
					<div className="flex flex-col gap-1.5 max-w-md">
						<p className="text-sm text-white/90">Something went wrong.</p>
						{import.meta.env.DEV && error instanceof Error && (
							<p className="text-[11px] text-white/60 break-words">
								{error.message}
							</p>
						)}
					</div>
					<div className="flex items-center gap-4 text-xs">
						<button
							type="button"
							onClick={reset}
							className="silver-plate px-3 py-1.5 cursor-pointer"
						>
							Retry
						</button>
						<Link
							to="/"
							onClick={reset}
							className="text-white/80 hover:text-white underline underline-offset-4"
						>
							Home
						</Link>
					</div>
				</div>
			)}
		>
			{children}
		</ErrorBoundary>
	);
}

function RootDocument({ children }: { children: React.ReactNode }) {
	useMetallicLight();
	const [snakeOpen, setSnakeOpen] = useState(false);
	const snakeStepRef = useRef(0);

	useEffect(() => {
		try {
			if (window.localStorage.getItem("capon-theme") === "black") {
				document.documentElement.dataset.theme = "black";
			}
			if (window.localStorage.getItem("capon-muted") === "1") {
				setAudioMuted(true);
			}
		} catch {
			// Ignore storage errors
		}

		const onPointerDown = (e: PointerEvent) => {
			unlockAudio();
			const target = e.target as Element | null;
			if (target?.closest("button, a, [role='tab']")) {
				playClick();
			}
		};

		const onKeyDown = (e: KeyboardEvent) => {
			unlockAudio();
			if (e.metaKey || e.ctrlKey || e.altKey) return;
			const target = e.target as HTMLElement | null;
			if (
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.isContentEditable)
			) {
				return;
			}
			const expected = SNAKE_CODE[snakeStepRef.current];
			const matched =
				expected.length === 1
					? e.key.toLowerCase() === expected
					: e.key === expected;
			if (matched) {
				snakeStepRef.current += 1;
				if (snakeStepRef.current === SNAKE_CODE.length) {
					snakeStepRef.current = 0;
					setSnakeOpen(true);
					playVaultOpen();
					return;
				}
				// Don't let the 'B' inside the Konami sequence toggle Black Mode
				if (expected === "b") return;
			} else if (e.key.startsWith("Arrow")) {
				snakeStepRef.current = e.key === SNAKE_CODE[0] ? 1 : 0;
			} else {
				snakeStepRef.current = 0;
			}
			if (e.key === "b" || e.key === "B") {
				const isBlack = document.documentElement.dataset.theme === "black";
				if (isBlack) {
					delete document.documentElement.dataset.theme;
				} else {
					document.documentElement.dataset.theme = "black";
				}
				try {
					window.localStorage.setItem(
						"capon-theme",
						isBlack ? "blue" : "black",
					);
				} catch {
					// Ignore storage errors
				}
				playTick();
			} else if (e.key === "m" || e.key === "M") {
				const nextMuted = !isAudioMuted();
				setAudioMuted(nextMuted);
				try {
					window.localStorage.setItem("capon-muted", nextMuted ? "1" : "0");
				} catch {
					// Ignore storage errors
				}
				if (!nextMuted) playTick();
			}
		};

		window.addEventListener("pointerdown", onPointerDown, { passive: true });
		window.addEventListener("keydown", onKeyDown);
		return () => {
			window.removeEventListener("pointerdown", onPointerDown);
			window.removeEventListener("keydown", onKeyDown);
		};
	}, []);

	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body className="min-h-screen">
				<InterfereProvider>
					<RouteErrorBoundary>{children}</RouteErrorBoundary>
				</InterfereProvider>
				{snakeOpen && (
					<Suspense fallback={null}>
						<ProjectSnake onClose={() => setSnakeOpen(false)} />
					</Suspense>
				)}
				<TanStackDevtools
					config={{
						position: "bottom-right",
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />,
						},
					]}
				/>
				<Scripts />
			</body>
		</html>
	);
}
