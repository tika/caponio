export interface CadMesh {
	/** Interleaved triangle vertices: [x, y, z, nx, ny, nz, ...] */
	triangles: Float32Array;
	/** Edge line segment endpoints: [x0, y0, z0, x1, y1, z1, ...] */
	edges: Float32Array;
}

type Vec3 = [number, number, number];

function sub(a: Vec3, b: Vec3): Vec3 {
	return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Vec3, b: Vec3): Vec3 {
	return [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0],
	];
}

function normalize(v: Vec3): Vec3 {
	const len = Math.hypot(v[0], v[1], v[2]) || 1;
	return [v[0] / len, v[1] / len, v[2] / len];
}

function rotPoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
	let [x, y, z] = p;
	if (rx !== 0) {
		const c = Math.cos(rx);
		const s = Math.sin(rx);
		const ny = y * c - z * s;
		const nz = y * s + z * c;
		y = ny;
		z = nz;
	}
	if (ry !== 0) {
		const c = Math.cos(ry);
		const s = Math.sin(ry);
		const nx = x * c + z * s;
		const nz = -x * s + z * c;
		x = nx;
		z = nz;
	}
	if (rz !== 0) {
		const c = Math.cos(rz);
		const s = Math.sin(rz);
		const nx = x * c - y * s;
		const ny = x * s + y * c;
		x = nx;
		y = ny;
	}
	return [x, y, z];
}

function xform(p: Vec3, pos: Vec3, rot: Vec3 = [0, 0, 0]): Vec3 {
	const r = rotPoint(p, rot[0], rot[1], rot[2]);
	return [r[0] + pos[0], r[1] + pos[1], r[2] + pos[2]];
}

class MeshBuilder {
	private tris: number[] = [];
	private lines: number[] = [];

	addTri(a: Vec3, b: Vec3, c: Vec3) {
		const n = normalize(cross(sub(b, a), sub(c, a)));
		this.tris.push(
			a[0],
			a[1],
			a[2],
			n[0],
			n[1],
			n[2],
			b[0],
			b[1],
			b[2],
			n[0],
			n[1],
			n[2],
			c[0],
			c[1],
			c[2],
			n[0],
			n[1],
			n[2],
		);
	}

	addQuad(a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
		this.addTri(a, b, c);
		this.addTri(a, c, d);
	}

	addEdge(a: Vec3, b: Vec3) {
		this.lines.push(a[0], a[1], a[2], b[0], b[1], b[2]);
	}

	addBox(pos: Vec3, size: Vec3, rot: Vec3 = [0, 0, 0]) {
		const hx = size[0] * 0.5;
		const hy = size[1] * 0.5;
		const hz = size[2] * 0.5;
		const local: Vec3[] = [
			[-hx, -hy, -hz],
			[hx, -hy, -hz],
			[hx, hy, -hz],
			[-hx, hy, -hz],
			[-hx, -hy, hz],
			[hx, -hy, hz],
			[hx, hy, hz],
			[-hx, hy, hz],
		];
		const v = local.map((p) => xform(p, pos, rot));

		// 6 faces (CCW outward)
		this.addQuad(v[0], v[3], v[2], v[1]); // -Z
		this.addQuad(v[4], v[5], v[6], v[7]); // +Z
		this.addQuad(v[0], v[1], v[5], v[4]); // -Y
		this.addQuad(v[3], v[7], v[6], v[2]); // +Y
		this.addQuad(v[0], v[4], v[7], v[3]); // -X
		this.addQuad(v[1], v[2], v[6], v[5]); // +X

		// 12 sharp edges
		const idx: Array<[number, number]> = [
			[0, 1],
			[1, 2],
			[2, 3],
			[3, 0],
			[4, 5],
			[5, 6],
			[6, 7],
			[7, 4],
			[0, 4],
			[1, 5],
			[2, 6],
			[3, 7],
		];
		for (const [i, j] of idx) {
			this.addEdge(v[i], v[j]);
		}
	}

	addCylinder(
		pos: Vec3,
		rTop: number,
		rBot: number,
		height: number,
		segs = 28,
		rot: Vec3 = [0, 0, 0],
		fluteStep = 0,
	) {
		const hy = height * 0.5;
		const top: Vec3[] = [];
		const bot: Vec3[] = [];
		for (let i = 0; i < segs; i++) {
			const a = (i / segs) * Math.PI * 2;
			const c = Math.cos(a);
			const s = Math.sin(a);
			top.push(xform([c * rTop, hy, s * rTop], pos, rot));
			bot.push(xform([c * rBot, -hy, s * rBot], pos, rot));
		}
		const cTop = xform([0, hy, 0], pos, rot);
		const cBot = xform([0, -hy, 0], pos, rot);

		for (let i = 0; i < segs; i++) {
			const j = (i + 1) % segs;
			this.addQuad(bot[i], bot[j], top[j], top[i]);
			if (rTop > 0.001) this.addTri(cTop, top[j], top[i]);
			if (rBot > 0.001) this.addTri(cBot, bot[i], bot[j]);

			this.addEdge(top[i], top[j]);
			this.addEdge(bot[i], bot[j]);
			if (fluteStep > 0 && i % fluteStep === 0) {
				this.addEdge(bot[i], top[i]);
			}
		}
	}

	addRing(
		pos: Vec3,
		rOuter: number,
		rInner: number,
		height: number,
		segs = 32,
		rot: Vec3 = [0, 0, 0],
		fluteStep = 0,
	) {
		const hy = height * 0.5;
		const ot: Vec3[] = [];
		const ob: Vec3[] = [];
		const it: Vec3[] = [];
		const ib: Vec3[] = [];
		for (let i = 0; i < segs; i++) {
			const a = (i / segs) * Math.PI * 2;
			const c = Math.cos(a);
			const s = Math.sin(a);
			ot.push(xform([c * rOuter, hy, s * rOuter], pos, rot));
			ob.push(xform([c * rOuter, -hy, s * rOuter], pos, rot));
			it.push(xform([c * rInner, hy, s * rInner], pos, rot));
			ib.push(xform([c * rInner, -hy, s * rInner], pos, rot));
		}
		for (let i = 0; i < segs; i++) {
			const j = (i + 1) % segs;
			// Outer wall
			this.addQuad(ob[i], ob[j], ot[j], ot[i]);
			// Inner wall
			this.addQuad(ib[j], ib[i], it[i], it[j]);
			// Top & bottom annular caps
			this.addQuad(it[i], it[j], ot[j], ot[i]);
			this.addQuad(ob[i], ob[j], ib[j], ib[i]);

			// Sharp rim edges
			this.addEdge(ot[i], ot[j]);
			this.addEdge(ob[i], ob[j]);
			this.addEdge(it[i], it[j]);
			this.addEdge(ib[i], ib[j]);
			if (fluteStep > 0 && i % fluteStep === 0) {
				this.addEdge(ob[i], ot[i]);
			}
		}
	}

	addTube(
		path: Vec3[],
		radii: number[],
		radialSegs = 12,
		ringEdgeStep = 3,
		longEdgeStep = 3,
	) {
		const n = path.length;
		if (n < 2) return;
		const rings: Vec3[][] = [];
		let prevNormal: Vec3 = [0, 1, 0];

		for (let i = 0; i < n; i++) {
			const pPrev = path[Math.max(0, i - 1)];
			const pNext = path[Math.min(n - 1, i + 1)];
			const tangent = normalize(sub(pNext, pPrev));

			let up = prevNormal;
			if (
				Math.abs(tangent[0] * up[0] + tangent[1] * up[1] + tangent[2] * up[2]) >
				0.92
			) {
				up = [1, 0, 0];
			}
			const binormal = normalize(cross(tangent, up));
			const normal = normalize(cross(binormal, tangent));
			prevNormal = normal;

			const r = radii[i];
			const ring: Vec3[] = [];
			for (let j = 0; j < radialSegs; j++) {
				const a = (j / radialSegs) * Math.PI * 2;
				const ca = Math.cos(a) * r;
				const sa = Math.sin(a) * r;
				ring.push([
					path[i][0] + normal[0] * ca + binormal[0] * sa,
					path[i][1] + normal[1] * ca + binormal[1] * sa,
					path[i][2] + normal[2] * ca + binormal[2] * sa,
				]);
			}
			rings.push(ring);
		}

		for (let i = 0; i < n - 1; i++) {
			const r0 = rings[i];
			const r1 = rings[i + 1];
			for (let j = 0; j < radialSegs; j++) {
				const jn = (j + 1) % radialSegs;
				this.addQuad(r0[j], r1[j], r1[jn], r0[jn]);
				if (longEdgeStep > 0 && j % longEdgeStep === 0) {
					this.addEdge(r0[j], r1[j]);
				}
			}
			if (ringEdgeStep > 0 && i % ringEdgeStep === 0) {
				for (let j = 0; j < radialSegs; j++) {
					this.addEdge(r0[j], r0[(j + 1) % radialSegs]);
				}
			}
		}

		// End caps + rim rings
		const startRing = rings[0];
		const endRing = rings[n - 1];
		for (let j = 0; j < radialSegs; j++) {
			const jn = (j + 1) % radialSegs;
			this.addTri(path[0], startRing[jn], startRing[j]);
			this.addTri(path[n - 1], endRing[j], endRing[jn]);
			this.addEdge(startRing[j], startRing[jn]);
			this.addEdge(endRing[j], endRing[jn]);
		}
	}

	build(): CadMesh {
		// Normalize to centered unit radius so all assemblies frame consistently
		let minX = Infinity;
		let maxX = -Infinity;
		let minY = Infinity;
		let maxY = -Infinity;
		let minZ = Infinity;
		let maxZ = -Infinity;

		for (let i = 0; i < this.tris.length; i += 6) {
			const x = this.tris[i];
			const y = this.tris[i + 1];
			const z = this.tris[i + 2];
			if (x < minX) minX = x;
			if (x > maxX) maxX = x;
			if (y < minY) minY = y;
			if (y > maxY) maxY = y;
			if (z < minZ) minZ = z;
			if (z > maxZ) maxZ = z;
		}
		for (let i = 0; i < this.lines.length; i += 3) {
			const x = this.lines[i];
			const y = this.lines[i + 1];
			const z = this.lines[i + 2];
			if (x < minX) minX = x;
			if (x > maxX) maxX = x;
			if (y < minY) minY = y;
			if (y > maxY) maxY = y;
			if (z < minZ) minZ = z;
			if (z > maxZ) maxZ = z;
		}

		const cx = (minX + maxX) * 0.5;
		const cy = (minY + maxY) * 0.5;
		const cz = (minZ + maxZ) * 0.5;
		const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ) || 1;
		const scale = 1.65 / span;

		const triangles = new Float32Array(this.tris.length);
		for (let i = 0; i < this.tris.length; i += 6) {
			triangles[i] = (this.tris[i] - cx) * scale;
			triangles[i + 1] = (this.tris[i + 1] - cy) * scale;
			triangles[i + 2] = (this.tris[i + 2] - cz) * scale;
			triangles[i + 3] = this.tris[i + 3];
			triangles[i + 4] = this.tris[i + 4];
			triangles[i + 5] = this.tris[i + 5];
		}

		const edges = new Float32Array(this.lines.length);
		for (let i = 0; i < this.lines.length; i += 3) {
			edges[i] = (this.lines[i] - cx) * scale;
			edges[i + 1] = (this.lines[i + 1] - cy) * scale;
			edges[i + 2] = (this.lines[i + 2] - cz) * scale;
		}

		return { triangles, edges };
	}
}

// Illustration of the quadruped in the CANIS simulation, facing -X.
// Leg joints are staggered to capture a mid-stride pose from the aisle walk.
function buildCanis(): CadMesh {
	const m = new MeshBuilder();
	const lateral: Vec3 = [Math.PI / 2, 0, 0];
	const forward: Vec3 = [0, 0, Math.PI / 2];
	m.addBox([0, 0.44, 0], [1.76, 0.35, 0.44]);
	m.addBox([0, 0.595, 0], [1.57, 0.11, 0.46]);
	m.addBox([0, 0.24, 0], [1.13, 0.075, 0.37]);
	m.addBox([-0.92, 0.435, 0], [0.12, 0.29, 0.42]);
	for (const side of [-1, 1]) {
		m.addBox([0, 0.66, side * 0.175], [1.28, 0.025, 0.026]);
		m.addBox([0, 0.422, side * 0.23], [0.91, 0.24, 0.025]);
		m.addCylinder([-0.99, 0.46, side * 0.108], 0.072, 0.072, 0.05, 28, forward);
		m.addCylinder([-1.02, 0.46, side * 0.108], 0.044, 0.044, 0.02, 24, forward);
		for (const end of [-1, 1]) {
			const hip = end * 0.67;
			const stride = side * end * 0.047;
			const knee = hip + 0.26 + stride;
			const foot = hip - 0.055 + stride * 1.65;
			const jointZ = side * 0.33;
			m.addCylinder([hip, 0.425, jointZ], 0.17, 0.17, 0.23, 30, lateral);
			m.addCylinder([hip, 0.425, side * 0.45], 0.11, 0.11, 0.028, 28, lateral);
			m.addCylinder([hip, 0.425, side * 0.47], 0.068, 0.068, 0.02, 24, lateral);
			m.addTube(
				[
					[hip, 0.43, jointZ],
					[hip + 0.05, 0.28, jointZ],
					[knee, -0.07, jointZ],
				],
				[0.138, 0.13, 0.072],
				16,
				0,
				4,
			);
			m.addCylinder([knee, -0.07, jointZ], 0.082, 0.082, 0.165, 24, lateral);
			m.addCylinder(
				[knee, -0.07, side * 0.424],
				0.043,
				0.043,
				0.03,
				20,
				lateral,
			);
			m.addTube(
				[
					[knee, -0.07, jointZ],
					[knee - 0.11, -0.24, jointZ],
					[foot, -0.65, jointZ],
				],
				[0.058, 0.047, 0.026],
				12,
				0,
				4,
			);
			m.addCylinder([foot, -0.66, jointZ], 0.04, 0.048, 0.075, 16);
		}
	}
	return m.build();
}

// Sculptural 4-line Stringman desk cable robot: two parallel 2020 V-slot rails,
// twin STS3215 servo winch drums at diagonally opposite powered corners, two
// passive swivel eyelets, and four tensioned lines suspending a central payload.
function buildCableRobot(): CadMesh {
	const m = new MeshBuilder();
	const railX = 0.78;
	const railY = 0.34;
	const railLen = 0.96;

	// Two parallel 2020 aluminum V-slot rails + low-profile corner legs
	for (const sx of [-1, 1]) {
		const rx = sx * railX;
		m.addBox([rx, railY, 0], [0.06, 0.06, railLen]);
		// Subtle V-slot groove rails along top/bottom faces
		m.addBox([rx, railY + 0.032, 0], [0.018, 0.008, railLen]);
		for (const sz of [-1, 1]) {
			const pz = sz * (railLen * 0.46);
			m.addBox([rx, railY - 0.31, pz], [0.055, 0.56, 0.055]);
			m.addBox([rx, railY - 0.59, pz], [0.13, 0.025, 0.13]);
		}
	}

	// Diagonal powered corners: (-railX, -z) and (+railX, +z)
	const poweredConfigs: Array<{ sx: number; sz: number }> = [
		{ sx: -1, sz: -1 },
		{ sx: 1, sz: 1 },
	];
	for (const { sx, sz } of poweredConfigs) {
		const rx = sx * railX;
		// Two STS3215 servos + saddles + flanged Ø32 mm drums per powered rail
		for (const offset of [0.16, 0.34]) {
			const dz = sz * (railLen * 0.5 - offset);
			// Saddle + servo housing
			m.addBox([rx, railY - 0.05, dz], [0.14, 0.04, 0.11]);
			m.addBox([rx, railY + 0.09, dz], [0.11, 0.11, 0.095]);
			// Flanged winding drum (bottom flange, core, top flange)
			m.addCylinder([rx, railY + 0.165, dz], 0.088, 0.088, 0.014, 24);
			m.addCylinder(
				[rx, railY + 0.195, dz],
				0.068,
				0.068,
				0.046,
				24,
				[0, 0, 0],
				6,
			);
			m.addCylinder([rx, railY + 0.225, dz], 0.088, 0.088, 0.014, 24);
		}
	}

	// Four swivel V623ZZ roller-fork eyelet stations (two powered, two passive)
	const payload: Vec3 = [0.06, -0.14, -0.05];
	const eyelets: Vec3[] = [];
	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) {
			const ex = sx * (railX - 0.11);
			const ey = railY - 0.09;
			const ez = sz * (railLen * 0.43);
			// Pedestal bracket + swivel collar + grooved V623ZZ roller
			m.addBox([sx * (railX - 0.04), railY - 0.055, ez], [0.11, 0.08, 0.065]);
			m.addCylinder([ex, ey, ez], 0.026, 0.026, 0.032, 16);
			m.addBox([ex, ey - 0.022, ez], [0.06, 0.012, 0.045]);
			m.addBox([ex, ey + 0.022, ez], [0.06, 0.012, 0.045]);
			eyelets.push([ex, ey, ez]);
		}
	}

	// Perimeter feed lines from outer drums to far passive eyelets
	m.addEdge(
		[-railX, railY + 0.195, -(railLen * 0.5 - 0.34)],
		[-railX + 0.11, railY - 0.09, railLen * 0.43],
	);
	m.addEdge(
		[railX, railY + 0.195, railLen * 0.5 - 0.34],
		[railX - 0.11, railY - 0.09, -railLen * 0.43],
	);

	// Four tensioned braided cables converging onto the suspended end-effector
	for (const anchor of eyelets) {
		m.addTube([anchor, payload], [0.0085, 0.0085], 6, 0, 2);
		m.addEdge(anchor, payload);
	}

	// Suspended central end-effector payload + gimbal ring
	m.addRing(
		[payload[0], payload[1] + 0.04, payload[2]],
		0.095,
		0.072,
		0.022,
		20,
	);
	m.addBox([payload[0], payload[1] - 0.03, payload[2]], [0.14, 0.11, 0.14]);
	m.addCylinder(
		[payload[0], payload[1] - 0.11, payload[2]],
		0.03,
		0.008,
		0.07,
		12,
	);

	return m.build();
}

// PoseFit v2: clean UR12e 6-axis industrial arm with offset cylindrical rotary
// joints, parallel gripper, and precision fixture plate on the base plane.
function buildPoseFit(): CadMesh {
	const m = new MeshBuilder();
	const axisZ: Vec3 = [Math.PI / 2, 0, 0];

	// Base pedestal & turret
	m.addCylinder([-0.55, -0.58, 0], 0.18, 0.2, 0.09, 28);
	m.addCylinder([-0.55, -0.46, 0], 0.13, 0.15, 0.18, 28);
	// J1/J2 shoulder joint drum (offset along +Z like a real UR arm)
	m.addCylinder([-0.55, -0.34, 0.07], 0.115, 0.115, 0.26, 26, axisZ);
	m.addCylinder([-0.55, -0.34, 0.21], 0.095, 0.095, 0.03, 24, axisZ);

	// Upper arm tubular link reaching up and forward
	const sh: Vec3 = [-0.55, -0.34, 0.16];
	const el: Vec3 = [-0.22, 0.38, 0.16];
	m.addTube([sh, el], [0.072, 0.068], 18, 0, 6);

	// J3 elbow drum (stepped back toward Z=0)
	m.addCylinder([-0.22, 0.38, 0.08], 0.095, 0.095, 0.24, 24, axisZ);
	m.addCylinder([-0.22, 0.38, 0.21], 0.075, 0.075, 0.028, 22, axisZ);

	// Forearm tubular link reaching forward & slightly down
	const wr: Vec3 = [0.42, 0.24, 0.0];
	m.addTube([[-0.22, 0.38, 0.0], wr], [0.056, 0.052], 16, 0, 6);

	// J4/J5/J6 compact UR wrist drums
	m.addCylinder([0.42, 0.24, 0.0], 0.074, 0.074, 0.17, 22, axisZ);
	m.addCylinder([0.42, 0.12, 0.06], 0.062, 0.062, 0.16, 22);
	m.addCylinder([0.42, 0.02, 0.06], 0.058, 0.058, 0.06, 22);

	// Compact eye-in-hand camera block & parallel gripper
	m.addBox([0.52, 0.02, 0.06], [0.065, 0.05, 0.065]);
	m.addBox([0.42, -0.05, 0.06], [0.15, 0.065, 0.085]);
	m.addBox([0.365, -0.15, 0.06], [0.024, 0.13, 0.042]);
	m.addBox([0.475, -0.15, 0.06], [0.024, 0.13, 0.042]);

	// Held M16 bolt + low-profile fixture plate directly below gripper
	m.addCylinder([0.42, -0.16, 0.06], 0.032, 0.032, 0.03, 6, [0, 0.2, 0], 1);
	m.addCylinder([0.42, -0.24, 0.06], 0.019, 0.019, 0.13, 14);
	m.addBox([0.42, -0.58, 0.06], [0.46, 0.075, 0.36]);
	m.addRing([0.42, -0.525, 0.06], 0.065, 0.038, 0.035, 20);
	m.addRing([0.56, -0.52, 0.12], 0.068, 0.038, 0.042, 6, [0, 0.3, 0], 1);

	return m.build();
}

// AM200 Hybrid Arm: crisp mechanical CAD model matching the matte-black &
// orange hybrid build (slotted baseplate, offset J1/J2 yaw fork, boxy STS3095
// shoulder/elbow servos, planar links, wrist camera pod, and 2-jaw gripper).
function buildAm200(): CadMesh {
	const m = new MeshBuilder();
	const axisZ: Vec3 = [Math.PI / 2, 0, 0];

	// Heavy slotted mounting baseplate & rear base servo mount
	m.addBox([0.38, -0.62, 0], [0.56, 0.06, 0.44]);
	m.addBox([0.54, -0.49, 0], [0.16, 0.21, 0.17]);
	m.addCylinder([0.32, -0.55, 0], 0.11, 0.11, 0.08, 22);

	// Hybrid J1/J2 yaw fork + lower STS3095 shoulder servo housing
	m.addBox([0.28, -0.44, 0], [0.24, 0.18, 0.22]);
	m.addBox([0.28, -0.27, 0], [0.17, 0.22, 0.16]);
	m.addCylinder([0.28, -0.22, 0], 0.078, 0.078, 0.24, 22, axisZ);

	// Side-plate upper arm twin cheeks + truss bridge leaning back slightly
	for (const sz of [-1, 1]) {
		m.addBox([0.34, 0.06, sz * 0.105], [0.22, 0.62, 0.032], [0, 0, -0.12]);
	}
	m.addBox([0.36, 0.06, 0], [0.14, 0.36, 0.14], [0, 0, -0.12]);

	// Upper STS3095 elbow servo + clevis cap
	m.addBox([0.38, 0.34, 0], [0.2, 0.2, 0.18]);
	m.addCylinder([0.28, 0.34, 0], 0.078, 0.078, 0.24, 22, axisZ);

	// Tapered forearm reaching forward (-X)
	m.addBox([-0.04, 0.26, 0], [0.64, 0.16, 0.14], [0, 0, 0.18]);
	m.addBox([0.14, 0.31, 0], [0.26, 0.21, 0.18], [0, 0, 0.18]);

	// Compact wrist pitch/yaw/roll clevis + servo stack
	m.addBox([-0.38, 0.19, 0], [0.14, 0.15, 0.14], [0, 0, 0.18]);
	m.addCylinder([-0.42, 0.19, 0], 0.058, 0.058, 0.17, 20, axisZ);
	m.addBox([-0.55, 0.24, 0], [0.22, 0.18, 0.17], [0, 0, -0.15]);

	// Wrist-mounted camera housing + lens barrel on top of wrist
	m.addBox([-0.58, 0.38, 0], [0.11, 0.14, 0.13], [0, 0, -0.25]);
	m.addCylinder([-0.64, 0.4, 0], 0.032, 0.032, 0.04, 18, [0, 0, Math.PI / 2]);

	// Asymmetric two-jaw gripper (fixed lower jaw + hinged upper moving jaw)
	m.addBox([-0.77, 0.18, 0.03], [0.28, 0.048, 0.055], [0, 0, -0.05]);
	m.addBox([-0.76, 0.3, -0.02], [0.28, 0.048, 0.055], [0, 0, 0.22]);

	return m.build();
}

const PROCEDURAL_BUILDERS: Record<string, () => CadMesh> = {
	canis: buildCanis,
	"cable-robot": buildCableRobot,
	posefit: buildPoseFit,
	am200: buildAm200,
};

const STL_MODELS: Record<string, string> = {
	opendose: "/models/opendose.stl",
	"ear-wearable": "/models/ear-wearable.stl",
};

const SKETCH_STL_MODELS: Record<string, string> = {
	am200: "/models/am200.stl",
	posefit: "/models/posefit.stl",
	opendose: "/models/opendose.stl",
	"ear-wearable": "/models/ear-wearable.stl",
};

const meshCache = new Map<string, CadMesh>();
const loadPromises = new Map<string, Promise<CadMesh | null>>();
const sketchCache = new Map<string, CadMesh>();
const sketchPromises = new Map<string, Promise<CadMesh | null>>();

export function hasCadMesh(slug: string): boolean {
	return (
		slug in PROCEDURAL_BUILDERS ||
		slug in STL_MODELS ||
		slug in SKETCH_STL_MODELS
	);
}

export function getSketchCadMesh(slug: string): CadMesh | null {
	const cached = sketchCache.get(slug);
	if (cached) return cached;
	if (slug in SKETCH_STL_MODELS) return null;
	return getCadMesh(slug);
}

export function loadSketchCadMesh(slug: string): Promise<CadMesh | null> {
	const cached = sketchCache.get(slug);
	if (cached) return Promise.resolve(cached);

	const url = SKETCH_STL_MODELS[slug];
	if (!url) return loadCadMesh(slug);

	const inflight = sketchPromises.get(slug);
	if (inflight) return inflight;

	const promise = fetch(url)
		.then((res) => (res.ok ? res.arrayBuffer() : null))
		.then((buf) => {
			if (!buf) return null;
			const mesh = parseBinaryStl(buf);
			sketchCache.set(slug, mesh);
			return mesh;
		})
		.catch(() => null);
	sketchPromises.set(slug, promise);
	return promise;
}

export function getCadMesh(slug: string): CadMesh | null {
	const cached = meshCache.get(slug);
	if (cached) return cached;
	const builder = PROCEDURAL_BUILDERS[slug];
	if (!builder) return null;
	const built = builder();
	meshCache.set(slug, built);
	return built;
}

export function loadCadMesh(slug: string): Promise<CadMesh | null> {
	const sync = getCadMesh(slug);
	if (sync) return Promise.resolve(sync);

	const url = STL_MODELS[slug];
	if (!url) return Promise.resolve(null);

	const inflight = loadPromises.get(slug);
	if (inflight) return inflight;

	const promise = fetch(url)
		.then((res) => (res.ok ? res.arrayBuffer() : null))
		.then((buf) => {
			if (!buf) return null;
			const mesh = parseBinaryStl(buf);
			meshCache.set(slug, mesh);
			return mesh;
		})
		.catch(() => null);
	loadPromises.set(slug, promise);
	return promise;
}

/**
 * Binary STL parser with automatic crease-edge extraction (> 24°),
 * ready for dropping real CAD exports into public/models/*.stl.
 */
export function parseBinaryStl(buffer: ArrayBuffer): CadMesh {
	const view = new DataView(buffer);
	const triCount = view.getUint32(80, true);
	const builder = new MeshBuilder();
	const edgeMap = new Map<
		string,
		{ a: Vec3; b: Vec3; n: Vec3; count: number }
	>();

	const quantKey = (p: Vec3) =>
		`${Math.round(p[0] * 1000)},${Math.round(p[1] * 1000)},${Math.round(p[2] * 1000)}`;

	let offset = 84;
	for (let i = 0; i < triCount; i++) {
		const a: Vec3 = [
			view.getFloat32(offset + 12, true),
			view.getFloat32(offset + 16, true),
			view.getFloat32(offset + 20, true),
		];
		const b: Vec3 = [
			view.getFloat32(offset + 24, true),
			view.getFloat32(offset + 28, true),
			view.getFloat32(offset + 32, true),
		];
		const c: Vec3 = [
			view.getFloat32(offset + 36, true),
			view.getFloat32(offset + 40, true),
			view.getFloat32(offset + 44, true),
		];
		offset += 50;

		builder.addTri(a, b, c);
		const n = normalize(cross(sub(b, a), sub(c, a)));
		const pairs: Array<[Vec3, Vec3]> = [
			[a, b],
			[b, c],
			[c, a],
		];
		for (const [p0, p1] of pairs) {
			const k0 = quantKey(p0);
			const k1 = quantKey(p1);
			const key = k0 < k1 ? `${k0}|${k1}` : `${k1}|${k0}`;
			const existing = edgeMap.get(key);
			if (!existing) {
				edgeMap.set(key, { a: p0, b: p1, n, count: 1 });
			} else {
				const dot =
					existing.n[0] * n[0] + existing.n[1] * n[1] + existing.n[2] * n[2];
				if (dot < 0.91) {
					builder.addEdge(existing.a, existing.b);
				}
				existing.count += 1;
			}
		}
	}

	for (const entry of edgeMap.values()) {
		if (entry.count === 1) {
			builder.addEdge(entry.a, entry.b);
		}
	}
	return builder.build();
}
