import { useEffect, useRef } from "react";
import { getCadMesh } from "@/lib/cadMeshes";

interface UploadedMesh {
	triBuf: WebGLBuffer;
	triCount: number;
	edgeBuf: WebGLBuffer;
	edgeCount: number;
}

interface SharedRenderer {
	canvas: HTMLCanvasElement;
	gl: WebGL2RenderingContext;
	solidProg: WebGLProgram;
	edgeProg: WebGLProgram;
	solidLocs: {
		aPos: number;
		aNorm: number;
		uMvp: WebGLUniformLocation | null;
		uNormalMat: WebGLUniformLocation | null;
		uGround: WebGLUniformLocation | null;
		uShadeBoost: WebGLUniformLocation | null;
	};
	edgeLocs: {
		aPos: number;
		uMvp: WebGLUniformLocation | null;
		uAlpha: WebGLUniformLocation | null;
	};
	meshes: Map<string, UploadedMesh>;
}

const SOLID_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
uniform mat4 uMvp;
uniform mat3 uNormalMat;
out vec3 vNorm;
out vec3 vViewPos;
void main() {
  vNorm = normalize(uNormalMat * aNorm);
  vViewPos = uNormalMat * aPos;
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;

const SOLID_FS = `#version 300 es
precision highp float;
in vec3 vNorm;
in vec3 vViewPos;
uniform vec3 uGround;
uniform float uShadeBoost;
out vec4 fragColor;

// Organic hash grain (fine risograph / xerox toner stipple, zero regular grid)
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec3 N = normalize(vNorm);
  vec3 V = normalize(vec3(0.0, 0.0, 3.45) - vViewPos);

  // High-contrast studio key + crisp specular + strong Fresnel rim (matches Y2K xerox plates)
  vec3 keyDir = normalize(vec3(0.38, 0.82, 0.45));
  vec3 rimDir = normalize(vec3(-0.65, 0.35, -0.45));
  vec3 H = normalize(keyDir + V);

  float diff = max(0.0, dot(N, keyDir));
  float spec = pow(max(0.0, dot(N, H)), 18.0) * 0.72;
  float rim = max(0.0, dot(N, rimDir)) * 0.25;
  float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.4) * 0.65;

  // S-curve contrast: deep shadows stay pure ground, lit crests blow out to bright white ink
  float raw = clamp(0.06 + diff * 0.74 + spec + rim + fresnel + uShadeBoost * 0.6, 0.0, 1.0);
  float lum = smoothstep(0.08, 0.92, raw);

  // True 1-bit binary xerox ink (pure white or pure ground, zero muddy grey)
  vec2 cell = floor(gl_FragCoord.xy * 0.5);
  float grain = mix(ign(cell), hash12(cell), 0.45);
  float ink = step(grain, lum);

  // Pure white specular highlights & razor rim
  if (lum > 0.86) ink = 1.0;

  vec3 col = mix(uGround, vec3(1.0), ink);
  fragColor = vec4(col, 1.0);
}`;

const EDGE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
uniform mat4 uMvp;
void main() {
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;

const EDGE_FS = `#version 300 es
precision highp float;
uniform float uAlpha;
out vec4 fragColor;
void main() {
  fragColor = vec4(1.0, 1.0, 1.0, uAlpha);
}`;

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

function getSharedRenderer(): SharedRenderer | null {
	if (typeof window === "undefined" || webglUnavailable) return null;
	if (sharedRenderer) return sharedRenderer;

	const canvas = document.createElement("canvas");
	canvas.width = 640;
	canvas.height = 400;
	const gl = canvas.getContext("webgl2", {
		antialias: true,
		alpha: true,
		depth: true,
		premultipliedAlpha: true,
		preserveDrawingBuffer: true,
	});
	if (!gl) {
		webglUnavailable = true;
		return null;
	}

	const solidProg = compileProgram(gl, SOLID_VS, SOLID_FS);
	const edgeProg = compileProgram(gl, EDGE_VS, EDGE_FS);
	if (!solidProg || !edgeProg) {
		webglUnavailable = true;
		return null;
	}

	sharedRenderer = {
		canvas,
		gl,
		solidProg,
		edgeProg,
		solidLocs: {
			aPos: 0,
			aNorm: 1,
			uMvp: gl.getUniformLocation(solidProg, "uMvp"),
			uNormalMat: gl.getUniformLocation(solidProg, "uNormalMat"),
			uGround: gl.getUniformLocation(solidProg, "uGround"),
			uShadeBoost: gl.getUniformLocation(solidProg, "uShadeBoost"),
		},
		edgeLocs: {
			aPos: 0,
			uMvp: gl.getUniformLocation(edgeProg, "uMvp"),
			uAlpha: gl.getUniformLocation(edgeProg, "uAlpha"),
		},
		meshes: new Map(),
	};
	return sharedRenderer;
}

function getUploadedMesh(r: SharedRenderer, slug: string): UploadedMesh | null {
	const existing = r.meshes.get(slug);
	if (existing) return existing;

	const { gl } = r;
	const data = getCadMesh(slug);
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

	// Model rotation R = Rx(pitch) * Ry(yaw) (column-major)
	const r00 = cy;
	const r01 = sx * sy;
	const r02 = -cx * sy;
	const r10 = 0;
	const r11 = cx;
	const r12 = sx;
	const r20 = sy;
	const r21 = -sx * cy;
	const r22 = cx * cy;

	// Perspective projection (fov ~34° for crisp architectural CAD feel)
	const f = 1 / Math.tan((34 * Math.PI) / 360);
	const near = 0.5;
	const far = 12;
	const nf = 1 / (near - far);
	const camZ = -3.45;

	const p00 = f / aspect;
	const p11 = f;
	const p22 = (far + near) * nf;
	const p23 = 2 * far * near * nf;

	// MVP = P * T(0, 0, camZ) * R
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
	target: HTMLCanvasElement,
	slug: string,
	yaw: number,
	pitch: number,
	active: boolean,
) {
	const r = getSharedRenderer();
	if (!r) return;
	const mesh = getUploadedMesh(r, slug);
	if (!mesh) return;

	const w = target.width;
	const h = target.height;
	if (w < 2 || h < 2) return;

	if (r.canvas.width !== w || r.canvas.height !== h) {
		r.canvas.width = w;
		r.canvas.height = h;
	}

	const { gl } = r;
	gl.viewport(0, 0, w, h);
	gl.enable(gl.DEPTH_TEST);
	gl.depthFunc(gl.LEQUAL);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

	const { mvp, normalMat } = buildMatrices(yaw, pitch, w / h);
	const isBlack = document.documentElement.dataset.theme === "black";

	// Pass 1: depth-occluded matte ground fill with subtle directional shading
	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
	gl.useProgram(r.solidProg);
	gl.enable(gl.POLYGON_OFFSET_FILL);
	gl.polygonOffset(1.4, 1.4);
	gl.uniformMatrix4fv(r.solidLocs.uMvp, false, mvp);
	gl.uniformMatrix3fv(r.solidLocs.uNormalMat, false, normalMat);
	if (isBlack) {
		gl.uniform3f(r.solidLocs.uGround, 0.0, 0.0, 0.0);
		gl.uniform1f(r.solidLocs.uShadeBoost, active ? 0.2 : 0.14);
	} else {
		gl.uniform3f(r.solidLocs.uGround, 0.0, 0.184, 1.0);
		gl.uniform1f(r.solidLocs.uShadeBoost, active ? 0.17 : 0.12);
	}

	gl.bindBuffer(gl.ARRAY_BUFFER, mesh.triBuf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
	gl.enableVertexAttribArray(1);
	gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
	gl.drawArrays(gl.TRIANGLES, 0, mesh.triCount);
	gl.disableVertexAttribArray(1);

	// Pass 2: crisp white CAD crease edges
	gl.disable(gl.POLYGON_OFFSET_FILL);
	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
	gl.useProgram(r.edgeProg);
	gl.uniformMatrix4fv(r.edgeLocs.uMvp, false, mvp);
	gl.uniform1f(r.edgeLocs.uAlpha, active ? 0.98 : 0.8);

	gl.bindBuffer(gl.ARRAY_BUFFER, mesh.edgeBuf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
	gl.drawArrays(gl.LINES, 0, mesh.edgeCount);

	const ctx2d = target.getContext("2d");
	if (!ctx2d) return;
	ctx2d.clearRect(0, 0, w, h);
	ctx2d.drawImage(r.canvas, 0, 0, w, h);
}

interface CadTurntableProps {
	slug: string;
	alt: string;
	active: boolean;
	className?: string;
}

/**
 * Shared-WebGL2 hidden-line 3D CAD turntable.
 * Zero idle CPU/GPU at rest: renders one crisp isometric frame and only ticks
 * requestAnimationFrame while hovered or coasting down with rotational inertia.
 */
export function CadTurntable({
	slug,
	alt,
	active,
	className = "",
}: CadTurntableProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const activeRef = useRef(active);
	const yawRef = useRef(0.62);
	const pitchRef = useRef(0.44);
	const velRef = useRef(0);
	const rafRef = useRef<number | null>(null);
	const lastTimeRef = useRef<number>(0);

	activeRef.current = active;

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		const syncSizeAndDraw = () => {
			const rect = canvas.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const w = Math.max(2, Math.round(rect.width * dpr));
			const h = Math.max(2, Math.round(rect.height * dpr));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
			renderCadFrame(
				canvas,
				slug,
				yawRef.current,
				pitchRef.current,
				activeRef.current,
			);
		};

		syncSizeAndDraw();

		const ro = new ResizeObserver(syncSizeAndDraw);
		ro.observe(canvas);

		const mo = new MutationObserver(syncSizeAndDraw);
		mo.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["data-theme"],
		});

		return () => {
			ro.disconnect();
			mo.disconnect();
		};
	}, [slug]);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		if (reduced) {
			renderCadFrame(canvas, slug, yawRef.current, pitchRef.current, active);
			return;
		}

		const tick = (now: number) => {
			const dt = lastTimeRef.current
				? Math.min(0.05, (now - lastTimeRef.current) / 1000)
				: 0.016;
			lastTimeRef.current = now;

			const targetVel = activeRef.current ? 1.15 : 0;
			const blend = activeRef.current
				? 1 - Math.exp(-dt * 6)
				: 1 - Math.exp(-dt * 4.5);
			velRef.current += (targetVel - velRef.current) * blend;
			yawRef.current += velRef.current * dt;

			const targetPitch = activeRef.current ? 0.38 : 0.44;
			pitchRef.current +=
				(targetPitch - pitchRef.current) * (1 - Math.exp(-dt * 5));

			renderCadFrame(
				canvas,
				slug,
				yawRef.current,
				pitchRef.current,
				activeRef.current,
			);

			if (activeRef.current || Math.abs(velRef.current) > 0.008) {
				rafRef.current = window.requestAnimationFrame(tick);
			} else {
				velRef.current = 0;
				rafRef.current = null;
				lastTimeRef.current = 0;
			}
		};

		if (active && rafRef.current === null) {
			lastTimeRef.current = 0;
			rafRef.current = window.requestAnimationFrame(tick);
		} else if (!active && rafRef.current === null) {
			renderCadFrame(canvas, slug, yawRef.current, pitchRef.current, false);
		}

		return () => {
			if (
				!activeRef.current &&
				rafRef.current !== null &&
				velRef.current === 0
			) {
				window.cancelAnimationFrame(rafRef.current);
				rafRef.current = null;
			}
		};
	}, [active, slug]);

	useEffect(() => {
		return () => {
			if (rafRef.current !== null) {
				window.cancelAnimationFrame(rafRef.current);
				rafRef.current = null;
			}
		};
	}, []);

	return (
		<canvas
			ref={canvasRef}
			role="img"
			aria-label={alt}
			className={`w-full h-full block pointer-events-none ${className}`}
		/>
	);
}
