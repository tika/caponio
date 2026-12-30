import { useEffect, useRef, useState } from "react";
import { getSketchCadMesh, loadSketchCadMesh } from "@/lib/cadMeshes";

interface UploadedMesh {
	triBuf: WebGLBuffer;
	triCount: number;
}

interface SketchRenderer {
	canvas: HTMLCanvasElement;
	gl: WebGL2RenderingContext;
	fbo: WebGLFramebuffer;
	normalTex: WebGLTexture;
	depthTex: WebGLTexture;
	fboW: number;
	fboH: number;
	quadBuf: WebGLBuffer;
	solidProg: WebGLProgram;
	postProg: WebGLProgram;
	solidLocs: {
		uMvp: WebGLUniformLocation | null;
		uNormalMat: WebGLUniformLocation | null;
	};
	postLocs: {
		uNormalTex: WebGLUniformLocation | null;
		uDepthTex: WebGLUniformLocation | null;
		uTexel: WebGLUniformLocation | null;
		uDpr: WebGLUniformLocation | null;
		uSeed: WebGLUniformLocation | null;
	};
	meshes: Map<string, UploadedMesh>;
}

const NEAR = 0.5;
const FAR = 12.0;

// Pass 1A: Write view-space normals into RGB, solid mask (0.5) into A, and 24-bit depth into depthTex
const SOLID_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
uniform mat4 uMvp;
uniform mat3 uNormalMat;
out vec3 vNorm;
void main() {
  vNorm = normalize(uNormalMat * aNorm);
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;

const SOLID_FS = `#version 300 es
precision highp float;
in vec3 vNorm;
out vec4 fragColor;
void main() {
  vec3 N = normalize(vNorm);
  if (!gl_FrontFacing) N = -N;
  fragColor = vec4(N * 0.5 + 0.5, 0.5);
}`;

// Pass 2: Hand-drawn technical pen shader (hidden-line removed silhouette + depth + crease + organic ink wobble)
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
uniform sampler2D uNormalTex;
uniform sampler2D uDepthTex;
uniform vec2 uTexel;
uniform float uDpr;
uniform float uSeed;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float linearizeDepth(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * ${NEAR.toFixed(1)} * ${FAR.toFixed(1)}) / (${(FAR + NEAR).toFixed(1)} - z * ${(FAR - NEAR).toFixed(1)});
}

void main() {
  // Logical CSS pixels so pen weight and wobble stay identical across 1x and Retina screens
  vec2 cssPx = gl_FragCoord.xy / max(uDpr, 1.0);

  // Subtle hand-drawn drafting-pen displacement (low-freq hand drift + fine nib tooth)
  vec2 pLow = cssPx * 0.034 + vec2(uSeed * 7.1, uSeed * 13.7);
  vec2 pMid = cssPx * 0.13 + vec2(uSeed * 23.3, uSeed * 5.9);
  vec2 wobblePx = vec2(
    (vnoise(pLow) - 0.5) * 0.78 + (vnoise(pMid) - 0.5) * 0.2,
    (vnoise(pLow + vec2(31.4, 17.2)) - 0.5) * 0.78 + (vnoise(pMid + vec2(11.8, 41.6)) - 0.5) * 0.2
  );
  vec2 uv = clamp(vUv + wobblePx * uDpr * uTexel, uTexel * 0.5, 1.0 - uTexel * 0.5);

  // Fine technical-pen weight with gentle organic nib pressure (0.72..1.02 CSS px)
  float pressure = 0.84 + 0.28 * vnoise(cssPx * 0.03 + vec2(19.2, uSeed * 3.1));
  vec2 stepPx = uTexel * (0.74 * uDpr * pressure);

  vec4 c0 = texture(uNormalTex, uv);
  vec4 cR = texture(uNormalTex, uv + vec2(stepPx.x, 0.0));
  vec4 cL = texture(uNormalTex, uv - vec2(stepPx.x, 0.0));
  vec4 cU = texture(uNormalTex, uv + vec2(0.0, stepPx.y));
  vec4 cD = texture(uNormalTex, uv - vec2(0.0, stepPx.y));

  float m0 = step(0.25, c0.a);
  float mR = step(0.25, cR.a);
  float mL = step(0.25, cL.a);
  float mU = step(0.25, cU.a);
  float mD = step(0.25, cD.a);

  // 1) Outer silhouette contour (object boundary against background)
  float maxMask = max(max(m0, max(mR, mL)), max(mU, mD));
  float minMask = min(min(m0, min(mR, mL)), min(mU, mD));
  float silEdge = maxMask - minMask;

  // 2) Hidden-line depth occlusion contour (24-bit depth discontinuities between overlapping parts)
  float depthEdge = 0.0;
  float normEdge = 0.0;
  if (m0 > 0.5 && mR > 0.5 && mL > 0.5 && mU > 0.5 && mD > 0.5) {
    float z0 = linearizeDepth(texture(uDepthTex, uv).r);
    float zR = linearizeDepth(texture(uDepthTex, uv + vec2(stepPx.x, 0.0)).r);
    float zL = linearizeDepth(texture(uDepthTex, uv - vec2(stepPx.x, 0.0)).r);
    float zU = linearizeDepth(texture(uDepthTex, uv + vec2(0.0, stepPx.y)).r);
    float zD = linearizeDepth(texture(uDepthTex, uv - vec2(0.0, stepPx.y)).r);

    // Second-derivative / jump detector ignores smooth slanted planes while catching true occlusions
    float dJump = max(
      max(abs(zR - z0), abs(zL - z0)),
      max(abs(zU - z0), abs(zD - z0))
    );
    float dLap = max(abs(zR + zL - 2.0 * z0), abs(zU + zD - 2.0 * z0));
    vec3 n0 = normalize(c0.rgb * 2.0 - 1.0);
    float grazing = 1.0 + 2.4 * (1.0 - abs(n0.z));
    depthEdge = smoothstep(0.045 * grazing, 0.12 * grazing, min(dJump, dLap * 1.35));

    // 3) Interior geometric crease edges (> ~38 deg normal break; zero decimation/facet striping)
    vec3 nR = normalize(cR.rgb * 2.0 - 1.0);
    vec3 nL = normalize(cL.rgb * 2.0 - 1.0);
    vec3 nU = normalize(cU.rgb * 2.0 - 1.0);
    vec3 nD = normalize(cD.rgb * 2.0 - 1.0);
    float minDot = min(min(dot(n0, nR), dot(n0, nL)), min(dot(n0, nU), dot(n0, nD)));
    normEdge = smoothstep(0.78, 0.52, minDot);
  }

  float line = max(max(silEdge, depthEdge), normEdge * 0.94);
  if (line <= 0.02) {
    fragColor = vec4(0.0);
    return;
  }

  // Crisp drafting-pen ink texture (subtle organic tooth, never blurry)
  float tooth = 0.86 + 0.14 * vnoise(cssPx * 0.35 + vec2(uSeed * 9.3, 4.7));
  float alpha = clamp(line * tooth, 0.0, 1.0);
  fragColor = vec4(alpha, alpha, alpha, alpha);
}`;

let sharedRenderer: SketchRenderer | null = null;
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

function getSketchRenderer(): SketchRenderer | null {
	if (typeof window === "undefined" || webglUnavailable) return null;
	if (sharedRenderer) return sharedRenderer;

	const canvas = document.createElement("canvas");
	canvas.width = 640;
	canvas.height = 480;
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

	const solidProg = compileProgram(gl, SOLID_VS, SOLID_FS);
	const postProg = compileProgram(gl, POST_VS, POST_FS);
	const fbo = gl.createFramebuffer();
	const normalTex = gl.createTexture();
	const depthTex = gl.createTexture();
	const quadBuf = gl.createBuffer();

	if (!solidProg || !postProg || !fbo || !normalTex || !depthTex || !quadBuf) {
		webglUnavailable = true;
		return null;
	}

	gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
		gl.STATIC_DRAW,
	);

	for (const tex of [normalTex, depthTex]) {
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	}

	sharedRenderer = {
		canvas,
		gl,
		fbo,
		normalTex,
		depthTex,
		fboW: 0,
		fboH: 0,
		quadBuf,
		solidProg,
		postProg,
		solidLocs: {
			uMvp: gl.getUniformLocation(solidProg, "uMvp"),
			uNormalMat: gl.getUniformLocation(solidProg, "uNormalMat"),
		},
		postLocs: {
			uNormalTex: gl.getUniformLocation(postProg, "uNormalTex"),
			uDepthTex: gl.getUniformLocation(postProg, "uDepthTex"),
			uTexel: gl.getUniformLocation(postProg, "uTexel"),
			uDpr: gl.getUniformLocation(postProg, "uDpr"),
			uSeed: gl.getUniformLocation(postProg, "uSeed"),
		},
		meshes: new Map(),
	};
	return sharedRenderer;
}

function ensureFboSize(r: SketchRenderer, w: number, h: number) {
	if (r.fboW === w && r.fboH === h) return;
	const { gl } = r;
	r.fboW = w;
	r.fboH = h;

	gl.bindTexture(gl.TEXTURE_2D, r.normalTex);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGBA8,
		w,
		h,
		0,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		null,
	);

	gl.bindTexture(gl.TEXTURE_2D, r.depthTex);
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.DEPTH_COMPONENT24,
		w,
		h,
		0,
		gl.DEPTH_COMPONENT,
		gl.UNSIGNED_INT,
		null,
	);

	gl.bindFramebuffer(gl.FRAMEBUFFER, r.fbo);
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		r.normalTex,
		0,
	);
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.DEPTH_ATTACHMENT,
		gl.TEXTURE_2D,
		r.depthTex,
		0,
	);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function getUploadedMesh(r: SketchRenderer, slug: string): UploadedMesh | null {
	const existing = r.meshes.get(slug);
	if (existing) return existing;

	const { gl } = r;
	const data = getSketchCadMesh(slug);
	if (!data) return null;
	const triBuf = gl.createBuffer();
	if (!triBuf) return null;

	gl.bindBuffer(gl.ARRAY_BUFFER, triBuf);
	gl.bufferData(gl.ARRAY_BUFFER, data.triangles, gl.STATIC_DRAW);

	const uploaded: UploadedMesh = {
		triBuf,
		triCount: data.triangles.length / 6,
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

	const f = 1 / Math.tan((33 * Math.PI) / 360);
	const nf = 1 / (NEAR - FAR);
	const camZ = -3.4;

	const p00 = f / aspect;
	const p11 = f;
	const p22 = (FAR + NEAR) * nf;
	const p23 = 2 * FAR * NEAR * nf;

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

function slugSeed(slug: string): number {
	let h = 1;
	for (let i = 0; i < slug.length; i++) {
		h = (h * 31 + slug.charCodeAt(i)) % 997;
	}
	return h / 97;
}

function renderSketchFrame(
	target: HTMLCanvasElement,
	slug: string,
	yaw: number,
	pitch: number,
	dpr: number,
) {
	const r = getSketchRenderer();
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
	ensureFboSize(r, w, h);

	const { gl } = r;
	const { mvp, normalMat } = buildMatrices(yaw, pitch, w / h);

	// Pass 1A: Solid normals + 24-bit depth buffer (hidden-line removal)
	gl.bindFramebuffer(gl.FRAMEBUFFER, r.fbo);
	gl.viewport(0, 0, w, h);
	gl.enable(gl.DEPTH_TEST);
	gl.depthFunc(gl.LEQUAL);
	gl.depthMask(true);
	gl.colorMask(true, true, true, true);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
	gl.useProgram(r.solidProg);
	gl.enable(gl.POLYGON_OFFSET_FILL);
	gl.polygonOffset(1.1, 1.1);
	gl.uniformMatrix4fv(r.solidLocs.uMvp, false, mvp);
	gl.uniformMatrix3fv(r.solidLocs.uNormalMat, false, normalMat);

	gl.bindBuffer(gl.ARRAY_BUFFER, mesh.triBuf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
	gl.enableVertexAttribArray(1);
	gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
	gl.drawArrays(gl.TRIANGLES, 0, mesh.triCount);
	gl.disableVertexAttribArray(1);
	gl.disable(gl.POLYGON_OFFSET_FILL);

	// Pass 2: Hand-drawn technical ink extraction to canvas
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	gl.viewport(0, 0, w, h);
	gl.disable(gl.DEPTH_TEST);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT);

	// biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
	gl.useProgram(r.postProg);
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, r.normalTex);
	gl.uniform1i(r.postLocs.uNormalTex, 0);
	gl.activeTexture(gl.TEXTURE1);
	gl.bindTexture(gl.TEXTURE_2D, r.depthTex);
	gl.uniform1i(r.postLocs.uDepthTex, 1);
	gl.uniform2f(r.postLocs.uTexel, 1 / w, 1 / h);
	gl.uniform1f(r.postLocs.uDpr, dpr);
	gl.uniform1f(r.postLocs.uSeed, slugSeed(slug));

	gl.bindBuffer(gl.ARRAY_BUFFER, r.quadBuf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.drawArrays(gl.TRIANGLES, 0, 6);

	const ctx = target.getContext("2d");
	if (!ctx) return;
	ctx.clearRect(0, 0, w, h);
	ctx.drawImage(r.canvas, 0, 0);
}

interface ProjectCadSketchProps {
	slug: string;
	title: string;
}

const DEFAULT_YAW = -0.62;
const DEFAULT_PITCH = 0.36;

export function ProjectCadSketch({ slug, title }: ProjectCadSketchProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const [meshReady, setMeshReady] = useState(
		() => getSketchCadMesh(slug) !== null,
	);
	const [dragging, setDragging] = useState(false);

	const poseRef = useRef({
		yaw: DEFAULT_YAW,
		pitch: DEFAULT_PITCH,
		velYaw: 0,
		dragging: false,
		lastX: 0,
		lastY: 0,
	});

	useEffect(() => {
		poseRef.current.yaw = DEFAULT_YAW;
		poseRef.current.pitch = DEFAULT_PITCH;
		poseRef.current.velYaw = 0;

		if (getSketchCadMesh(slug) !== null) {
			setMeshReady(true);
			return;
		}
		setMeshReady(false);
		let cancelled = false;
		void loadSketchCadMesh(slug).then((loaded) => {
			if (!cancelled && loaded) setMeshReady(true);
		});
		return () => {
			cancelled = true;
		};
	}, [slug]);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || !meshReady) return;

		const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
		let dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));

		const syncSize = () => {
			const rect = canvas.getBoundingClientRect();
			dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
			const nextW = Math.max(2, Math.round(rect.width * dpr));
			const nextH = Math.max(2, Math.round(rect.height * dpr));
			if (canvas.width !== nextW || canvas.height !== nextH) {
				canvas.width = nextW;
				canvas.height = nextH;
			}
			renderSketchFrame(
				canvas,
				slug,
				poseRef.current.yaw,
				poseRef.current.pitch,
				dpr,
			);
		};

		syncSize();
		const ro = new ResizeObserver(syncSize);
		ro.observe(canvas);

		let raf = 0;
		let lastTs = performance.now();

		const tick = (now: number) => {
			const dt = Math.min((now - lastTs) / 1000, 0.05);
			lastTs = now;
			const p = poseRef.current;

			if (!p.dragging) {
				if (Math.abs(p.velYaw) > 0.002) {
					p.yaw += p.velYaw * dt;
					p.velYaw *= Math.exp(-5.5 * dt);
				} else if (!mqReduced.matches) {
					p.yaw += 0.22 * dt;
				}
			}

			renderSketchFrame(canvas, slug, p.yaw, p.pitch, dpr);

			if (!mqReduced.matches || p.dragging || Math.abs(p.velYaw) > 0.002) {
				raf = requestAnimationFrame(tick);
			} else {
				raf = 0;
			}
		};

		const wake = () => {
			if (!raf) {
				lastTs = performance.now();
				raf = requestAnimationFrame(tick);
			}
		};

		if (!mqReduced.matches) {
			raf = requestAnimationFrame(tick);
		}

		const onPointerDown = (e: PointerEvent) => {
			if (e.button !== 0) return;
			canvas.setPointerCapture(e.pointerId);
			poseRef.current.dragging = true;
			poseRef.current.lastX = e.clientX;
			poseRef.current.lastY = e.clientY;
			poseRef.current.velYaw = 0;
			setDragging(true);
			wake();
		};

		const onPointerMove = (e: PointerEvent) => {
			const p = poseRef.current;
			if (!p.dragging) return;
			const dx = e.clientX - p.lastX;
			const dy = e.clientY - p.lastY;
			p.lastX = e.clientX;
			p.lastY = e.clientY;
			p.yaw += dx * 0.01;
			p.pitch = Math.max(-1.05, Math.min(1.05, p.pitch + dy * 0.008));
			p.velYaw = dx * 0.35;
			if (mqReduced.matches) {
				renderSketchFrame(canvas, slug, p.yaw, p.pitch, dpr);
			}
		};

		const endDrag = () => {
			if (!poseRef.current.dragging) return;
			poseRef.current.dragging = false;
			setDragging(false);
		};

		canvas.addEventListener("pointerdown", onPointerDown);
		canvas.addEventListener("pointermove", onPointerMove);
		canvas.addEventListener("pointerup", endDrag);
		canvas.addEventListener("pointercancel", endDrag);

		return () => {
			ro.disconnect();
			if (raf) cancelAnimationFrame(raf);
			canvas.removeEventListener("pointerdown", onPointerDown);
			canvas.removeEventListener("pointermove", onPointerMove);
			canvas.removeEventListener("pointerup", endDrag);
			canvas.removeEventListener("pointercancel", endDrag);
		};
	}, [meshReady, slug]);

	return (
		<div className="mt-2 w-full max-w-90">
			<canvas
				ref={canvasRef}
				role="img"
				aria-label={`${title} interactive CAD line drawing`}
				className={
					dragging
						? "block aspect-[4/3] w-full touch-none select-none cursor-grabbing"
						: "block aspect-[4/3] w-full touch-none select-none cursor-grab"
				}
			/>
		</div>
	);
}
