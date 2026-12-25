import { useEffect, useRef, useState } from "react";
import { createGyroSynth, playMetalEngage } from "@/lib/audio";

interface ChromeAutonomyProps {
	width?: number;
	height?: number;
	excited?: boolean;
	muted?: boolean;
	className?: string;
}

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform vec2 u_rot;
uniform vec2 u_spin;
uniform float u_crazy;
uniform float u_time;

mat2 rot2(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

// Smooth union for subtle liquid-chrome feel
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Tapered 3D arc (two opposing sculpted gimbal blades in a plane)
float sdGimbalRing(vec3 p, float R, float rTube, float gapAngle) {
  float a = atan(p.y, p.x);
  float af = abs(mod(a + 3.14159265, 3.14159265) - 1.5707963);
  float halfArc = 1.5707963 - gapAngle;
  float clamped = clamp(af, 0.0, halfArc);
  float diff = af - clamped;

  float tipFactor = 1.0 - smoothstep(halfArc * 0.52, halfArc, af);
  float rLocal = rTube * (0.56 + 0.44 * tipFactor);

  float rho = length(p.xy);
  float dAlong = R * diff;
  vec2 q = vec2(rho - R, p.z);
  return length(vec3(q, dAlong)) - rLocal;
}

float map(vec3 p) {
  // Overall assembly tilt from cursor + excited gyroscopic precession wobble
  float wobbleX = sin(u_time * 17.0) * 0.22 * u_crazy;
  float wobbleY = cos(u_time * 13.5) * 0.18 * u_crazy;
  p.xz *= rot2(u_rot.x + wobbleX);
  p.yz *= rot2(u_rot.y + wobbleY);

  // Free-floating central chrome sphere — breathes & vibrates slightly on overdrive
  vec3 coreOff = vec3(
    sin(u_time * 19.0),
    cos(u_time * 15.0),
    sin(u_time * 11.0)
  ) * 0.055 * u_crazy;
  float coreR = 0.34 + 0.03 * sin(u_time * 2.4) + 0.055 * u_crazy * sin(u_time * 22.0);
  float core = length(p - coreOff) - coreR;

  // Outer sculpted 3D gimbal ring — continuous independent gyroscopic rotation
  vec3 p1 = p;
  p1.yz *= rot2(0.58 + sin(u_spin.x * 0.5) * 0.28);
  p1.xz *= rot2(-0.22 + u_spin.x * 0.35);
  p1.xy *= rot2(u_spin.x);
  float outerRing = sdGimbalRing(p1, 1.30 + 0.06 * u_crazy, 0.155, 0.30);

  // Inner orthogonal stabilization ring — counter-rotates faster on perpendicular axis
  vec3 p2 = p;
  p2.yz *= rot2(-0.82 + cos(u_spin.y * 0.45) * 0.32);
  p2.xz *= rot2(0.45 - u_spin.y * 0.4);
  p2.xy *= rot2(-u_spin.y * 1.25);
  float innerRing = sdGimbalRing(p2, 0.84 - 0.03 * u_crazy, 0.122, 0.34);

  // Subtle liquid-mercury blending only during hover overdrive
  float rings = smin(outerRing, innerRing, 0.03 + 0.09 * u_crazy);
  return min(core, rings);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0018, -0.0018);
  return normalize(
    e.xyy * map(p + e.xyy) +
    e.yyx * map(p + e.yyx) +
    e.yxy * map(p + e.yxy) +
    e.xxx * map(p + e.xxx)
  );
}

// High-contrast studio HDRI environment map for authentic liquid chrome
vec3 envChrome(vec3 rd) {
  float y = rd.y;
  float az = atan(rd.z, rd.x);

  vec3 skyTop = vec3(0.76, 0.86, 1.0);
  vec3 skyMid = vec3(0.96, 0.98, 1.0);
  vec3 horizonDark = vec3(0.04, 0.08, 0.24);
  vec3 groundCobalt = vec3(0.02, 0.20, 0.95);
  vec3 groundDeep = vec3(0.02, 0.05, 0.18);

  vec3 col;
  if (y > 0.0) {
    col = mix(skyMid, skyTop, smoothstep(0.0, 0.75, y));
    float band = smoothstep(0.15, 0.55, sin(az * 2.0 + y * 5.0) * 0.5 + 0.5);
    col = mix(col, vec3(1.0), band * 0.45);
  } else {
    col = mix(horizonDark, groundCobalt, smoothstep(0.0, -0.32, y));
    col = mix(col, groundDeep, smoothstep(-0.42, -0.92, y));
  }

  float strip1 = smoothstep(0.92, 0.985, dot(rd, normalize(vec3(-0.45, 0.78, 0.42))));
  float strip2 = smoothstep(0.94, 0.992, dot(rd, normalize(vec3(0.62, 0.52, 0.58))));
  float rim = smoothstep(0.86, 0.97, dot(rd, normalize(vec3(0.1, -0.25, -0.96))));

  col += vec3(1.4) * strip1;
  col += vec3(1.12, 1.18, 1.28) * strip2;
  col += vec3(0.55, 0.75, 1.0) * rim;

  float hGlint = exp(-abs(y - 0.03) * 28.0);
  col += vec3(0.95, 0.98, 1.0) * hGlint * 0.85;

  return col;
}

void main() {
  vec2 p = (v_uv * 2.0 - 1.0);
  p.x *= u_res.x / u_res.y;

  // Generous camera distance so wild 3D gimbal spins never clip the canvas
  vec3 ro = vec3(0.0, 0.12, 4.35);
  vec3 rd = normalize(vec3(p * 0.86, -2.05));

  float t = 0.0;
  bool hit = false;
  for (int i = 0; i < 64; i++) {
    vec3 pos = ro + rd * t;
    float d = map(pos);
    if (d < 0.0015) {
      hit = true;
      break;
    }
    if (t > 9.0) break;
    t += d;
  }

  if (!hit) {
    fragColor = vec4(0.0);
    return;
  }

  vec3 pos = ro + rd * t;
  vec3 n = calcNormal(pos);
  vec3 refl = reflect(rd, n);

  // Chromatic dispersion intensifies subtly during hover overdrive
  float disp = 0.015 + 0.045 * u_crazy;
  vec3 colR = envChrome(normalize(refl + vec3(disp, 0.0, 0.0)));
  vec3 colG = envChrome(refl);
  vec3 colB = envChrome(normalize(refl - vec3(disp, 0.0, 0.0)));
  vec3 col = vec3(colR.r, colG.g, colB.b);

  float fresnel = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  col = mix(col * 0.95, vec3(0.97, 0.99, 1.0), fresnel * (0.55 + 0.25 * u_crazy));

  col = col / (col + vec3(0.65)) * 1.5;

  float alpha = smoothstep(0.0, 0.14, max(dot(n, -rd), 0.0) + 0.08);
  fragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}`;

function mountChromeGl(
	canvas: HTMLCanvasElement,
	width: number,
	height: number,
	excitedRef: { current: boolean },
	muted: boolean,
	onFirstFrame: () => void,
): (() => void) | undefined {
	const gl = canvas.getContext("webgl2", {
		alpha: true,
		antialias: true,
		premultipliedAlpha: false,
		preserveDrawingBuffer: true,
	});
	if (!gl) return;

	const compile = (type: number, src: string) => {
		const s = gl.createShader(type);
		if (!s) return null;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
			gl.deleteShader(s);
			return null;
		}
		return s;
	};

	const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
	const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
	if (!vs || !fs) return;

	const prog = gl.createProgram();
	if (!prog) return;
	gl.attachShader(prog, vs);
	gl.attachShader(prog, fs);
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2RenderingContext.useProgram is not a React hook
	gl.useProgram(prog);

	const vao = gl.createVertexArray();
	gl.bindVertexArray(vao);
	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
		gl.STATIC_DRAW,
	);
	const locPos = gl.getAttribLocation(prog, "a_pos");
	gl.enableVertexAttribArray(locPos);
	gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

	const uRes = gl.getUniformLocation(prog, "u_res");
	const uRot = gl.getUniformLocation(prog, "u_rot");
	const uSpin = gl.getUniformLocation(prog, "u_spin");
	const uCrazy = gl.getUniformLocation(prog, "u_crazy");
	const uTime = gl.getUniformLocation(prog, "u_time");

	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	canvas.width = Math.round(width * dpr);
	canvas.height = Math.round(height * dpr);
	gl.viewport(0, 0, canvas.width, canvas.height);

	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	let tx = 0.25;
	let ty = 0.32;
	let rx = tx;
	let ry = ty;
	let spinOuter = 0.4;
	let spinInner = 0.9;
	let spinVelOuter = 0.55;
	let spinVelInner = 0.85;
	let crazy = 0;
	let selfHovered = false;
	let wasExcited = false;
	let firstPainted = false;
	let lastT = performance.now();
	let rafId = 0;
	const gyro = reduced || muted ? null : createGyroSynth();

	const render = (t: number) => {
		const dt = Math.min((t - lastT) * 0.001, 0.05);
		lastT = t;

		const isExcited = excitedRef.current || selfHovered;
		if (isExcited && !wasExcited && !reduced && !muted) {
			playMetalEngage();
		}
		wasExcited = isExcited;
		const targetCrazy = isExcited ? 1.0 : 0.0;

		if (!reduced) {
			rx += (tx - rx) * 0.09;
			ry += (ty - ry) * 0.09;

			// Smooth ramp into overdrive + inertial coast-down on release
			crazy += (targetCrazy - crazy) * (isExcited ? 0.12 : 0.045);

			const targetVelOuter = isExcited ? 6.8 : 0.55;
			const targetVelInner = isExcited ? 10.5 : 0.85;
			spinVelOuter +=
				(targetVelOuter - spinVelOuter) * (isExcited ? 0.1 : 0.035);
			spinVelInner +=
				(targetVelInner - spinVelInner) * (isExcited ? 0.1 : 0.035);

			spinOuter += spinVelOuter * dt;
			spinInner += spinVelInner * dt;

			gyro?.update(crazy, spinVelInner);
		}

		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.bindVertexArray(vao);
		gl.uniform2f(uRes, canvas.width, canvas.height);
		gl.uniform2f(uRot, rx, ry);
		gl.uniform2f(uSpin, spinOuter, spinInner);
		gl.uniform1f(uCrazy, crazy);
		gl.uniform1f(uTime, t * 0.001);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

		if (!firstPainted) {
			firstPainted = true;
			onFirstFrame();
		}
	};

	// Paint immediately on mount so the canvas is never blank before the first rAF
	render(lastT);

	if (reduced) {
		return () => {
			gl.deleteBuffer(buf);
			gl.deleteVertexArray(vao);
			gl.deleteProgram(prog);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
		};
	}

	const onPointerMove = (e: PointerEvent) => {
		if (e.pointerType !== "mouse") return;
		const w = window.innerWidth || 1;
		const h = window.innerHeight || 1;
		const nx = (e.clientX / w - 0.5) * 2;
		const ny = (e.clientY / h - 0.5) * 2;
		tx = nx * 1.1;
		ty = 0.25 + ny * 0.7;
	};

	const onEnter = () => {
		selfHovered = true;
	};
	const onLeave = () => {
		selfHovered = false;
	};

	const loop = (t: number) => {
		if (!document.hidden) {
			render(t);
		} else {
			lastT = t;
		}
		rafId = window.requestAnimationFrame(loop);
	};

	rafId = window.requestAnimationFrame(loop);
	window.addEventListener("pointermove", onPointerMove, { passive: true });
	canvas.addEventListener("pointerenter", onEnter);
	canvas.addEventListener("pointerleave", onLeave);

	return () => {
		gyro?.dispose();
		window.cancelAnimationFrame(rafId);
		window.removeEventListener("pointermove", onPointerMove);
		canvas.removeEventListener("pointerenter", onEnter);
		canvas.removeEventListener("pointerleave", onLeave);
		gl.deleteBuffer(buf);
		gl.deleteVertexArray(vao);
		gl.deleteProgram(prog);
		gl.deleteShader(vs);
		gl.deleteShader(fs);
	};
}

/**
 * Interactive 3D liquid-chrome Autonomy Gimbal sculpture rendered in WebGL2.
 * Counter-rotating gyroscopic rings track cursor tilt and rev into high-RPM
 * liquid-chrome overdrive on hover, coasting down with rotational inertia.
 */
export function ChromeAutonomy({
	width = 88,
	height = 52,
	excited = false,
	muted = false,
	className = "",
}: ChromeAutonomyProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const excitedRef = useRef(excited);
	const [glReady, setGlReady] = useState(false);
	excitedRef.current = excited;

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const onContextLost = (e: Event) => {
			e.preventDefault();
			setGlReady(false);
		};
		canvas.addEventListener("webglcontextlost", onContextLost);
		let cleanup: (() => void) | undefined;
		try {
			cleanup = mountChromeGl(canvas, width, height, excitedRef, muted, () => {
				setGlReady(true);
			});
		} catch {
			setGlReady(false);
		}
		return () => {
			canvas.removeEventListener("webglcontextlost", onContextLost);
			cleanup?.();
		};
	}, [width, height, muted]);

	return (
		<span
			style={{ width, height }}
			className={`relative inline-block shrink-0 ${className}`}
		>
			<img
				src="/rd-mark.png"
				alt=""
				aria-hidden="true"
				width={width}
				height={height}
				fetchPriority="high"
				className={[
					"absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-150 ease-out motion-reduce:transition-none",
					glReady ? "opacity-0" : "opacity-100",
				].join(" ")}
				draggable={false}
			/>
			<canvas
				ref={canvasRef}
				style={{ width, height }}
				className="relative block w-full h-full"
			/>
		</span>
	);
}
