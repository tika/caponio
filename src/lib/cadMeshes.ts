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

function buildOpenDose(): CadMesh {
	const m = new MeshBuilder();
	// Knurled cylindrical outer chassis
	m.addRing([0, -0.1, 0], 0.92, 0.72, 0.72, 36, [0, 0, 0], 2);
	// Lower base plate
	m.addCylinder([0, -0.44, 0], 0.92, 0.88, 0.08, 36);
	// Top captive flange ring
	m.addRing([0, 0.3, 0], 0.96, 0.64, 0.1, 36);
	// 4 countersunk M3 fastener bores on top flange
	for (let i = 0; i < 4; i++) {
		const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
		m.addCylinder(
			[Math.cos(a) * 0.8, 0.355, Math.sin(a) * 0.8],
			0.055,
			0.055,
			0.03,
			12,
		);
	}
	// Central eccentric rotor + 3 dosing rollers
	m.addCylinder([0, 0.12, 0], 0.32, 0.32, 0.34, 24);
	m.addBox([0, 0.3, 0], [0.22, 0.03, 0.04]); // coin-slotted fastener
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + 0.3;
		m.addCylinder(
			[Math.cos(a) * 0.44, 0.16, Math.sin(a) * 0.44],
			0.15,
			0.15,
			0.28,
			18,
		);
	}
	// Dual side compression port barbs
	m.addCylinder([1.15, -0.05, 0.14], 0.08, 0.08, 0.56, 14, [0, 0, Math.PI / 2]);
	m.addCylinder([1.15, -0.05, -0.14], 0.08, 0.08, 0.56, 14, [
		0,
		0,
		Math.PI / 2,
	]);
	return m.build();
}

function buildJumpingRobot(): CadMesh {
	const m = new MeshBuilder();
	// Top brushless actuator head
	m.addCylinder([0, 0.92, 0], 0.34, 0.34, 0.24, 24, [0, 0, 0], 6);
	m.addCylinder([0, 0.72, 0], 0.14, 0.14, 0.18, 16);

	// Central helical compression spring
	const helix: Vec3[] = [];
	const radii: number[] = [];
	const turns = 6.5;
	const steps = 78;
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		const a = t * turns * Math.PI * 2;
		helix.push([Math.cos(a) * 0.15, 0.62 - t * 1.18, Math.sin(a) * 0.15]);
		radii.push(0.032);
	}
	m.addTube(helix, radii, 8, 12, 4);

	// 4-bar articulated leg linkages (left & right symmetric arms)
	for (const side of [-1, 1]) {
		// Upper link
		m.addBox([side * 0.34, 0.48, 0], [0.58, 0.08, 0.1], [0, 0, side * -0.78]);
		// Knee pivot boss
		m.addCylinder([side * 0.56, 0.22, 0], 0.09, 0.09, 0.18, 16, [
			Math.PI / 2,
			0,
			0,
		]);
		// Lower link to foot
		m.addBox([side * 0.32, -0.22, 0], [0.92, 0.08, 0.1], [0, 0, side * 0.98]);
	}

	// Compliant circular elastomer foot pad
	m.addCylinder([0, -0.76, 0], 0.42, 0.48, 0.12, 28);
	m.addRing([0, -0.68, 0], 0.26, 0.14, 0.08, 20);
	return m.build();
}

function buildEarCuff(): CadMesh {
	const m = new MeshBuilder();
	// Sculptural variable-radius C-cuff loft with dorsal crest tapering to inner tip
	const path: Vec3[] = [];
	const radii: number[] = [];
	const steps = 44;
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		const theta = -0.35 + t * Math.PI * 1.48;
		const rMajor = 0.72 + Math.sin(t * Math.PI) * 0.12;
		const x = Math.cos(theta) * rMajor;
		const z = Math.sin(theta) * rMajor;
		const y = Math.sin(t * Math.PI * 1.5) * 0.22 - t * 0.1;
		path.push([x, y, z]);
		// Thick sculpted dorsal crest in the middle, sleek taper at both ends
		const bell = Math.sin(t * Math.PI);
		radii.push(0.065 + bell * bell * 0.17);
	}
	m.addTube(path, radii, 16, 4, 4);

	// Acoustic retention cap at inner tip
	const tip = path[0];
	m.addCylinder(
		[tip[0], tip[1], tip[2]],
		0.14,
		0.14,
		0.06,
		18,
		[0.4, 0.2, 0.6],
	);
	return m.build();
}

function buildAgentHarness(): CadMesh {
	const m = new MeshBuilder();
	// Hexagonal orchestrator ingress node
	m.addCylinder([-0.85, 0.28, 0], 0.28, 0.28, 0.24, 6, [0, 0, 0], 1);
	// 4 parallel bounded worker lanes
	for (let i = 0; i < 4; i++) {
		const z = (i - 1.5) * 0.34;
		m.addBox([0, 0.22, z], [0.76, 0.1, 0.18]);
		m.addEdge([-0.58, 0.28, 0], [-0.38, 0.22, z]);
		m.addEdge([0.38, 0.22, z], [0.62, 0.16, 0]);
	}
	// Append-only checkpoint timeline spine underneath
	m.addBox([0, -0.34, 0], [1.65, 0.09, 0.28]);
	for (let i = -3; i <= 3; i++) {
		m.addBox([i * 0.22, -0.25, 0], [0.06, 0.09, 0.22]);
	}
	// Merge verifier sink node
	m.addCylinder([0.88, 0.16, 0], 0.28, 0.28, 0.24, 6, [0, 0, 0], 1);
	return m.build();
}

function buildHapticDial(): CadMesh {
	const m = new MeshBuilder();
	// Beveled machined base flange
	m.addCylinder([0, -0.28, 0], 0.96, 1.02, 0.18, 36);
	// 12 recessed magnetic detent poles around flange
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		m.addCylinder(
			[Math.cos(a) * 0.82, -0.18, Math.sin(a) * 0.82],
			0.04,
			0.04,
			0.03,
			10,
		);
	}
	// Knurled rotary cap
	m.addCylinder([0, 0.14, 0], 0.68, 0.7, 0.64, 36, [0, 0, 0], 2);
	// Top chamfer ring + finger dimple
	m.addRing([0, 0.47, 0], 0.66, 0.56, 0.04, 36);
	m.addCylinder([0.32, 0.47, 0.14], 0.12, 0.1, 0.04, 16);
	return m.build();
}

function buildTendonGripper(): CadMesh {
	const m = new MeshBuilder();
	// Palm mounting hub + actuator flange
	m.addCylinder([0, -0.58, 0], 0.48, 0.52, 0.22, 24, [0, 0, 0], 4);
	m.addRing([0, -0.44, 0], 0.44, 0.24, 0.1, 24);
	// 3 radially symmetric 2-segment flexure fingers
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2;
		const ca = Math.cos(a);
		const sa = Math.sin(a);
		// Proximal phalanx angled slightly outward
		m.addBox([ca * 0.46, -0.06, sa * 0.46], [0.14, 0.68, 0.16], [0, -a, -0.22]);
		// Flexure hinge joint
		m.addCylinder([ca * 0.52, 0.28, sa * 0.52], 0.075, 0.075, 0.18, 12, [
			Math.PI / 2,
			-a,
			0,
		]);
		// Distal tip curving inward to grasp
		m.addBox([ca * 0.36, 0.56, sa * 0.36], [0.12, 0.54, 0.14], [0, -a, 0.52]);
		// Tendon line from center pulley to fingertip
		m.addEdge([ca * 0.14, -0.42, sa * 0.14], [ca * 0.22, 0.78, sa * 0.22]);
	}
	return m.build();
}

function buildImuPod(): CadMesh {
	const m = new MeshBuilder();
	// Low-profile CNC aluminum enclosure
	m.addBox([0, -0.08, 0], [1.32, 0.26, 0.96]);
	// 4 corner M2.5 mounting bores
	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) {
			m.addCylinder([sx * 0.54, 0.06, sz * 0.36], 0.06, 0.06, 0.03, 12);
		}
	}
	// Primary 9-DOF IMU & MCU packages on top
	m.addBox([-0.14, 0.14, -0.04], [0.56, 0.18, 0.48]);
	m.addBox([0.36, 0.11, 0.16], [0.28, 0.12, 0.28]);
	// Orthogonal 3-axis inertial triad
	m.addEdge([-0.14, 0.23, -0.04], [-0.14, 0.92, -0.04]); // Z
	m.addEdge([-0.14, 0.23, -0.04], [0.56, 0.23, -0.04]); // X
	m.addEdge([-0.14, 0.23, -0.04], [-0.14, 0.23, 0.62]); // Y
	m.addCylinder([-0.14, 0.94, -0.04], 0.035, 0.035, 0.035, 10);
	return m.build();
}

function buildPlanarLinkage(): CadMesh {
	const m = new MeshBuilder();
	// Ground base bar with two fixed pivot pins
	m.addBox([0, -0.42, 0], [1.46, 0.1, 0.18]);
	m.addCylinder([-0.58, -0.34, 0], 0.11, 0.11, 0.28, 16, [Math.PI / 2, 0, 0]);
	m.addCylinder([0.58, -0.34, 0], 0.11, 0.11, 0.28, 16, [Math.PI / 2, 0, 0]);
	// Input crank link
	m.addBox([-0.46, -0.04, 0.12], [0.1, 0.68, 0.08], [0, 0, -0.35]);
	m.addCylinder([-0.34, 0.26, 0.12], 0.08, 0.08, 0.22, 14, [Math.PI / 2, 0, 0]);
	// Coupler bar
	m.addBox([0.08, 0.34, 0.2], [0.92, 0.1, 0.08], [0, 0, 0.18]);
	// Output rocker link
	m.addBox([0.54, 0.04, 0.12], [0.1, 0.82, 0.08], [0, 0, 0.08]);
	m.addCylinder([0.5, 0.42, 0.14], 0.08, 0.08, 0.22, 14, [Math.PI / 2, 0, 0]);
	// Coupler-curve trajectory loop traced above mechanism
	const loopSegs = 28;
	for (let i = 0; i < loopSegs; i++) {
		const a0 = (i / loopSegs) * Math.PI * 2;
		const a1 = ((i + 1) / loopSegs) * Math.PI * 2;
		m.addEdge(
			[Math.cos(a0) * 0.48 + 0.04, Math.sin(a0) * 0.22 + 0.66, 0.2],
			[Math.cos(a1) * 0.48 + 0.04, Math.sin(a1) * 0.22 + 0.66, 0.2],
		);
	}
	return m.build();
}

const MESH_CACHE = new Map<string, CadMesh>();

export function getCadMesh(slug: string): CadMesh {
	const cached = MESH_CACHE.get(slug);
	if (cached) return cached;

	let mesh: CadMesh;
	switch (slug) {
		case "opendose":
			mesh = buildOpenDose();
			break;
		case "jumping-robot":
			mesh = buildJumpingRobot();
			break;
		case "ear-cuff":
			mesh = buildEarCuff();
			break;
		case "agent-harness":
			mesh = buildAgentHarness();
			break;
		case "haptic-rotary-dial":
			mesh = buildHapticDial();
			break;
		case "tendon-gripper":
			mesh = buildTendonGripper();
			break;
		case "imu-telemetry-pod":
			mesh = buildImuPod();
			break;
		case "planar-linkage-solver":
			mesh = buildPlanarLinkage();
			break;
		default:
			mesh = buildOpenDose();
	}
	MESH_CACHE.set(slug, mesh);
	return mesh;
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
