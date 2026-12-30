import { useEffect, useEffectEvent, useRef } from "react";
import { type CadMesh, loadCadMesh } from "@/lib/cadMeshes";

interface UploadedMesh {
	triBuf: WebGLBuffer;
	triCount: number;
	edgeBuf: WebGLBuffer;
	edgeCount: number;
}

interface SharedRenderer {
	canvas: HTMLCanvasElement;
	gl: WebGL2RenderingContext;
	fbo: WebGLFramebuffer;
	fboTex: WebGLTexture;
	fboDepth: WebGLRenderbuffer;
	fboW: number;
	fboH: number;
	quadBuf: WebGLBuffer;
	solidProg: WebGLProgram;
	edgeProg: WebGLProgram;
	postProg: WebGLProgram;
	solidLocs: {
		uMvp: WebGLUniformLocation | null;
		uNormalMat: WebGLUniformLocation | null;
		uBoost: WebGLUniformLocation | null;
	};
	edgeLocs: {
		uMvp: WebGLUniformLocation | null;
	};
	postLocs: {
		uTex: WebGLUniformLocation | null;
		uTexel: WebGLUniformLocation | null;
		uActive: WebGLUniformLocation | null;
		uDotScale: WebGLUniformLocation | null;
	};
	meshes: Map<string, UploadedMesh>;
}

// Pass 1A: Balanced studio-lit luminance + elevation AO into FBO (R = luminance, A = object mask)
const SOLID_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
uniform mat4 uMvp;
uniform mat3 uNormalMat;
out vec3 vNorm;
out vec3 vViewPos;
out vec3 vObjPos;
void main() {
  vNorm = normalize(uNormalMat * aNorm);
  vViewPos = uNormalMat * aPos;
  vObjPos = aPos;
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;

const SOLID_FS = `#version 300 es
precision highp float;
in vec3 vNorm;
in vec3 vViewPos;
in vec3 vObjPos;
uniform float uBoost;
out vec4 fragColor;
void main() {
  vec3 N = normalize(vNorm);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vec3(0.0, 0.0, 3.65) - vViewPos);

  // Balanced studio rig: overhead key + strong front-side fill so vertical cylinder walls
  // carry readable halftone dots instead of dropping to empty blue, while flat top planes stay textured
  vec3 topKey = normalize(vec3(-0.15, 0.72, 0.68));
  vec3 sideL = normalize(vec3(-0.76, 0.22, 0.62));
  vec3 sideR = normalize(vec3(0.76, 0.22, 0.62));
  vec3 H = normalize(topKey + V);

  float topDiff = max(0.0, dot(N, topKey));
  float sideFill = (max(0.0, dot(N, sideL)) + max(0.0, dot(N, sideR))) * 0.44;
  float spec = pow(max(0.0, dot(N, H)), 24.0) * 0.16;
  float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.2) * 0.24;

  // Gentle elevation AO: recessed cavities darker, raised features brighter
  float elev = smoothstep(-0.68, 0.62, vObjPos.y);
  float ao = mix(0.72, 1.0, elev);

  // Keep flat top planes inside 0.56..0.72 (visible halftone, never solid white)
  // and front walls inside 0.34..0.54 (never empty void)
  float lum = clamp((0.18 + topDiff * 0.28 + sideFill * 0.55 + spec + fresnel) * ao + uBoost * 0.4, 0.14, 0.74);
  fragColor = vec4(lum, lum, lum, 1.0);
}`;

// Pass 1B: Razor-sharp pure-white bevel/crease edges into FBO
const EDGE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
uniform mat4 uMvp;
void main() {
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;

const EDGE_FS = `#version 300 es
precision highp float;
out vec4 fragColor;
void main() {
  fragColor = vec4(1.0, 1.0, 1.0, 1.0);
}`;

// Pass 2: Fullscreen Y2K Xerox 1-bit stipple + organic silhouette toner splatter
const POST_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const POST_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uActive;
uniform float uDotScale;
out vec4 fragColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec4 center = texture(uTex, vUv);
  vec2 px = floor(gl_FragCoord.xy);
  vec2 printDot = floor(gl_FragCoord.xy * uDotScale);

  if (center.a > 0.5) {
    // Inside object: crisp multi-density xerox halftone (fine 1px micro-grain + medium print screen)
    // Pure white (1.0) is reserved strictly for Pass 1B bevel/crease edges
    float coarse = ign(printDot);
    float fine = hash12(px);
    float screen = mix(coarse, fine, 0.28);
    float lum = smoothstep(0.06, 0.88, center.r);
    float ink = step(screen, lum);
    if (center.r > 0.96) ink = 1.0;

    float alpha = ink * mix(0.9, 1.0, uActive);
    fragColor = vec4(alpha, alpha, alpha, alpha);
    return;
  }

  // Outside silhouette: 3 concentric proximity rings for multi-scale xerox toner dispersion
  float near1 = 0.0;
  float near2 = 0.0;
  float near3 = 0.0;
  float rScale = 1.0 / max(uDotScale, 0.35);
  float r1 = 2.0 * rScale;
  float r2 = 5.2 * rScale;
  float r3 = 10.0 * rScale;

  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.78539816;
    vec2 dir = vec2(cos(ang), sin(ang)) * uTexel;
    near1 = max(near1, texture(uTex, vUv + dir * r1).a);
    near2 = max(near2, texture(uTex, vUv + dir * r2).a);
    near3 = max(near3, texture(uTex, vUv + dir * r3).a);
  }

  float halo = near1 * 0.55 + near2 * 0.28 + near3 * 0.14;
  if (halo <= 0.01) {
    fragColor = vec4(0.0);
    return;
  }

  // Mixed particle densities:
  // 1) Fine 1px micro-dust hugging the silhouette
  float fineDust = step(1.0 - halo * 0.28, hash12(px + vec2(11.7, 29.3)));
  // 2) Medium ~1.8px toner grains scattering mid-range
  vec2 medCell = floor(gl_FragCoord.xy * 0.55);
  float medGrain = step(1.0 - (near1 * 0.14 + near2 * 0.1), hash12(medCell + vec2(43.1, 17.9)));
  // 3) Rare stray ~2.5px ink flecks drifting further out
  vec2 strayCell = floor(gl_FragCoord.xy * 0.4);
  float strayFleck = step(0.992, hash12(strayCell + vec2(87.3, 53.1))) * max(near2, near3);

  float speck = clamp(fineDust * 0.85 + medGrain + strayFleck, 0.0, 1.0);
  if (speck <= 0.01) {
    fragColor = vec4(0.0);
    return;
  }

  float alpha = speck * mix(0.7, 0.9, uActive);
  fragColor = vec4(alpha, alpha, alpha, alpha);
}`;

let sharedCanvas: HTMLCanvasElement | null = null;
let sharedRenderer: SharedRenderer | null = null;
let webglUnavailable = false;

function compileProgram(
	gl: WebGL2RenderingContext,
	vsSrc: string,
	fsSrc: string,
): WebGLProgram | null {
	const vs = gl.createShader(gl.VERTEX_SHADER);
	const fs = gl.createShader(gl.FRAGMENT_SHADER);
	if (!vs || !fs) return null;
	gl.shaderSource(vs, vsSrc);
	gl.compileShader(vs);
	gl.shaderSource(fs, fsSrc);
	gl.compileShader(fs);
	if (
		!gl.getShaderParameter(vs, gl.COMPILE_STATUS) ||
		!gl.getShaderParameter(fs, gl.COMPILE_STATUS)
	) {
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		return null;
	}
	const prog = gl.createProgram();
	if (!prog) return null;
	gl.attachShader(prog, vs);
	gl.attachShader(prog, fs);
	gl.linkProgram(prog);
	gl.deleteShader(vs);
	gl.deleteShader(fs);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
		gl.deleteProgram(prog);
		return null;
	}
	return prog;
}

function getSharedCanvas() {
	if (sharedCanvas) return sharedCanvas;
	const canvas = document.createElement("canvas");
	canvas.addEventListener("webglcontextlost", (event) => {
		event.preventDefault();
		// All programs and mesh buffers must be rebuilt on restoration.
		sharedRenderer = null;
	});
	sharedCanvas = canvas;
	return canvas;
}

function getSharedRenderer(canvas: HTMLCanvasElement): SharedRenderer | null {
	if (webglUnavailable) return null;
	if (sharedRenderer) return sharedRenderer;
	const gl = canvas.getContext("webgl2", {
		antialias: false,
		alpha: true,
		depth: true,
		premultipliedAlpha: true,
		preserveDrawingBuffer: true,
	});
	if (!gl) {
		webglUnavailable = true;
		return null;
	}
	if (gl.isContextLost()) return null;

	const solidProg = compileProgram(gl, SOLID_VS, SOLID_FS);
	const edgeProg = compileProgram(gl, EDGE_VS, EDGE_FS);
	const postProg = compileProgram(gl, POST_VS, POST_FS);
	const fbo = gl.createFramebuffer();
	const fboTex = gl.createTexture();
	const fboDepth = gl.createRenderbuffer();
	const quadBuf = gl.createBuffer();

	if (
		!solidProg ||
		!edgeProg ||
		!postProg ||
		!fbo ||
		!fboTex ||
		!fboDepth ||
		!quadBuf
	) {
		webglUnavailable = !gl.isContextLost();
		return null;
	}

	gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
		gl.STATIC_DRAW,
	);

	gl.bindTexture(gl.TEXTURE_2D, fboTex);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

	sharedRenderer = {
		canvas,
		gl,
		fbo,
		fboTex,
		fboDepth,
		fboW: 0,
		fboH: 0,
		quadBuf,
		solidProg,
		edgeProg,
		postProg,
		solidLocs: {
			uMvp: gl.getUniformLocation(solidProg, "uMvp"),
			uNormalMat: gl.getUniformLocation(solidProg, "uNormalMat"),
			uBoost: gl.getUniformLocation(solidProg, "uBoost"),
		},
		edgeLocs: {
			uMvp: gl.getUniformLocation(edgeProg, "uMvp"),
		},
		postLocs: {
			uTex: gl.getUniformLocation(postProg, "uTex"),
			uTexel: gl.getUniformLocation(postProg, "uTexel"),
			uActive: gl.getUniformLocation(postProg, "uActive"),
			uDotScale: gl.getUniformLocation(postProg, "uDotScale"),
		},
		meshes: new Map(),
	};
	return sharedRenderer;
}

function ensureFboSize(r: SharedRenderer, w: number, h: number) {
	if (r.fboW === w && r.fboH === h) return;
	const { gl } = r;
	r.fboW = w;
	r.fboH = h;

	gl.bindTexture(gl.TEXTURE_2D, r.fboTex);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGBA,
		w,
		h,
		0,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		null,
	);

	gl.bindRenderbuffer(gl.RENDERBUFFER, r.fboDepth);
	gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);

	gl.bindFramebuffer(gl.FRAMEBUFFER, r.fbo);
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		r.fboTex,
		0,
	);
	gl.framebufferRenderbuffer(
		gl.FRAMEBUFFER,
		gl.DEPTH_ATTACHMENT,
		gl.RENDERBUFFER,
		r.fboDepth,
	);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function getUploadedMesh(
	r: SharedRenderer,
	slug: string,
	data: CadMesh,
): UploadedMesh | null {
	const existing = r.meshes.get(slug);
	if (existing) return existing;

	const { gl } = r;
	const triBuf = gl.createBuffer();
	const edgeBuf = gl.createBuffer();
	if (!triBuf || !edgeBuf) return null;

	gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
	gl.bufferData(gl.ARRAY_BUFFER, data.triangles, gl.STATIC_DRAW);

	gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
	gl.bufferData(gl.ARRAY_BUFFER, data.edges, gl.STATIC_DRAW);

	const uploaded: UploadedMesh = {
		triBuf,
		triCount: data.triangles.length / 6,
		edgeBuf,
		edgeCount: data.edges.length / 3,
	};
	r.meshes.set(slug, uploaded);
	return uploaded;
}

function buildMatrices(
	yaw: number,
	pitch: number,
	aspect: number,
): { mvp: Float32Array; normalMat: Float32Array } {
	const cy = Math.cos(yaw);
	const sy = Math.sin(yaw);
	const cx = Math.cos(pitch);
	const sx = Math.sin(pitch);

	const r00 = cy;
	const r01 = sx * sy;
	const r02 = -cx * sy;
	const r10 = 0;
	const r11 = cx;
	const r12 = sx;
	const r20 = sy;
	const r21 = -sx * cy;
	const r22 = cx * cy;

	const f = 1 / Math.tan((34 * Math.PI) / 360);
	const near = 0.5;
	const far = 12;
	const nf = 1 / (near - far);
	const camZ = -3.65;

	const p00 = f / aspect;
	const p11 = f;
	const p22 = (far + near) * nf;
	const p23 = 2 * far * near * nf;

	const mvp = new Float32Array([
		p00 * r00,
		p11 * r01,
		p22 * r02,
		-r02,
		p00 * r10,
		p11 * r11,
		p22 * r12,
		-r12,
		p00 * r20,
		p11 * r21,
		p22 * r22,
		-r22,
		0,
		0,
		p22 * camZ + p23,
		-camZ,
	]);

	const normalMat = new Float32Array([
		r00,
		r01,
		r02,
		r10,
		r11,
		r12,
		r20,
		r21,
		r22,
	]);

	return { mvp, normalMat };
}

function renderCadFrame(
	r: SharedRenderer,
	mesh: UploadedMesh,
	ctx2d: CanvasRenderingContext2D,
	w: number,
	h: number,
	yaw: number,
	pitch: number,
	active: boolean,
) {
	if (r.canvas.width !== w || r.canvas.height !== h) {
		r.canvas.width = w;
		r.canvas.height = h;
	}
	ensureFboSize(r, w, h);

	const { gl } = r;
	const { mvp, normalMat } = buildMatrices(yaw, pitch, w / h);

	// Pass 1: Render 3D CAD luminance + mask into offscreen FBO
	gl.bindFramebuffer(gl.FRAMEBUFFER, r.fbo);
	gl.viewport(0, 0, w, h);
	gl.enable(gl.DEPTH_TEST);
	gl.depthFunc(gl.LEQUAL);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
	gl.useProgram(r.solidProg);
	gl.enable(gl.POLYGON_OFFSET_FILL);
	gl.polygonOffset(0.8, 0.8);
	gl.uniformMatrix4fv(r.solidLocs.uMvp, false, mvp);
	gl.uniformMatrix3fv(r.solidLocs.uNormalMat, false, normalMat);
	gl.uniform1f(r.solidLocs.uBoost, active ? 0.08 : 0.02);

	gl.bindBuffer(gl.ARRAY_BUFFER, mesh.triBuf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
	gl.enableVertexAttribArray(1);
	gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
	gl.drawArrays(gl.TRIANGLES, 0, mesh.triCount);
	gl.disableVertexAttribArray(1);

	// Subtle bright bevel highlights into FBO
	gl.disable(gl.POLYGON_OFFSET_FILL);
	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
	gl.useProgram(r.edgeProg);
	gl.uniformMatrix4fv(r.edgeLocs.uMvp, false, mvp);
	gl.bindBuffer(gl.ARRAY_BUFFER, mesh.edgeBuf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
	gl.drawArrays(gl.LINES, 0, mesh.edgeCount);

	// Pass 2: Fullscreen 1-bit Y2K xerox + organic silhouette toner splatter
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	gl.viewport(0, 0, w, h);
	gl.disable(gl.DEPTH_TEST);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT);

	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
	gl.useProgram(r.postProg);
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, r.fboTex);
	gl.uniform1i(r.postLocs.uTex, 0);
	gl.uniform2f(r.postLocs.uTexel, 1 / w, 1 / h);
	gl.uniform1f(r.postLocs.uActive, active ? 1 : 0);
	// Keep halftone dots crisp and fine (~1.3px on cards, ~2px on home stage) — never chunky bricks
	gl.uniform1f(r.postLocs.uDotScale, Math.min(0.82, Math.max(0.48, 540 / w)));

	gl.bindBuffer(gl.ARRAY_BUFFER, r.quadBuf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.drawArrays(gl.TRIANGLES, 0, 6);

	// Preserve the last good 2D copy while the shared context is lost.
	if (gl.isContextLost()) return false;
	if (ctx2d.canvas.width !== w) ctx2d.canvas.width = w;
	if (ctx2d.canvas.height !== h) ctx2d.canvas.height = h;
	ctx2d.clearRect(0, 0, w, h);
	ctx2d.drawImage(r.canvas, 0, 0, w, h);
	return true;
}

interface CadTurntableProps {
	slug: string;
	alt: string;
	active: boolean;
	className?: string;
	onReady?: () => void;
}

/**
 * Shared-WebGL2 2-pass Y2K xerox + silhouette toner-splatter 3D CAD turntable.
 * Static at rest; smoothly spins up while hovered.
 */
export function CadTurntable({
	slug,
	alt,
	active,
	className = "",
	onReady,
}: CadTurntableProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const activeRef = useRef(active);
	const onActiveChange = useRef<(() => void) | null>(null);
	const notifyReady = useEffectEvent(() => onReady?.());

	useEffect(() => {
		activeRef.current = active;
		onActiveChange.current?.();
	}, [active]);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || webglUnavailable) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const source = getSharedCanvas();
		let renderer = getSharedRenderer(source);
		if (!renderer && webglUnavailable) return;

		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
		let data: CadMesh | null = null;
		let mesh: UploadedMesh | null = null;
		let failed = false;
		let cancelled = false;
		let ready = false;
		let dirty = true;
		let width = 0;
		let height = 0;
		let yaw = 0.62;
		let pitch = 0.44;
		let velocity = 0;
		let lastTime = 0;
		let frame: number | null = null;

		const stop = () => {
			if (frame !== null) window.cancelAnimationFrame(frame);
			frame = null;
			lastTime = 0;
			velocity = 0;
		};

		const draw = (now?: number) => {
			frame = null;
			if (!renderer || !data || document.hidden || width < 2 || height < 2) {
				return;
			}
			mesh ??= getUploadedMesh(renderer, slug, data);
			if (!mesh) return;

			const hovered = activeRef.current;
			const spinning = hovered && !reduced.matches;
			if (spinning && now !== undefined) {
				const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
				lastTime = now;
				velocity += (1.15 - velocity) * (1 - Math.exp(-dt * 6));
				yaw += velocity * dt;
				pitch += (0.38 - pitch) * (1 - Math.exp(-dt * 5));
				dirty = true;
			}

			if (dirty) {
				const rendered = renderCadFrame(
					renderer,
					mesh,
					ctx,
					width,
					height,
					yaw,
					pitch,
					hovered,
				);
				if (!rendered) return;
				dirty = false;
				if (!ready) {
					ready = true;
					notifyReady();
				}
			}
			if (spinning) frame = window.requestAnimationFrame(draw);
		};

		const refresh = () => {
			stop();
			draw();
		};

		const load = () => {
			failed = false;
			void loadCadMesh(slug).then((result) => {
				if (cancelled) return;
				data = result;
				failed = !result;
				if (result) refresh();
			});
		};

		onActiveChange.current = () => {
			dirty = true;
			if (activeRef.current && failed) load();
			else refresh();
		};

		const resize = new ResizeObserver(([entry]) => {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const w = Math.round(entry.contentRect.width * dpr);
			const h = Math.round(entry.contentRect.height * dpr);
			if (width === w && height === h) return;
			width = w;
			height = h;
			dirty = true;
			refresh();
		});

		const onLost = () => {
			stop();
			renderer = null;
			mesh = null;
			dirty = true;
		};
		const onRestored = () => {
			renderer = getSharedRenderer(source);
			refresh();
		};

		source.addEventListener("webglcontextlost", onLost);
		source.addEventListener("webglcontextrestored", onRestored);
		document.addEventListener("visibilitychange", refresh);
		reduced.addEventListener("change", refresh);
		resize.observe(canvas);
		load();

		return () => {
			cancelled = true;
			stop();
			onActiveChange.current = null;
			resize.disconnect();
			reduced.removeEventListener("change", refresh);
			document.removeEventListener("visibilitychange", refresh);
			source.removeEventListener("webglcontextlost", onLost);
			source.removeEventListener("webglcontextrestored", onRestored);
		};
	}, [slug]);

	return (
		<canvas
			ref={canvasRef}
			role="img"
			aria-label={alt || undefined}
			aria-hidden={!alt}
			className={`w-full h-full block pointer-events-none ${className}`}
		/>
	);
}
