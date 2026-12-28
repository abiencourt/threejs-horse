import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// All geometry is generated here. No imported model, game assets or textures.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, roughness = 0.8, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const coat = mat(0x9d542d, 0.74);
const coatDark = mat(0x743c26, 0.78);
const muzzleMat = mat(0xb78d75, 0.9);
const ivory = mat(0xe4c593, 0.85);
const maneMat = mat(0xb99968, 0.9);
const dark = mat(0x302b25, 0.78);
const eyeMat = mat(0x191510, 0.22);
const gleam = mat(0xe9ded0, 0.3);
const teal = mat(0x356a62);
const gold = mat(0xc8aa6a, 0.75);
const leather = mat(0x51392b);
const sphere = new THREE.SphereGeometry(1, 24, 16);
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 16);
const yAxis = V(0, 1, 0);
function addMesh(parent, geometry, material, pos = V(0, 0, 0), shadows = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(pos);
  if (shadows) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  parent.add(mesh);
  return mesh;
}
function ell(parent, pos, scale, material, rotation = 0) {
  const m = addMesh(parent, sphere, material, V(...pos));
  m.scale.set(...scale);
  m.rotation.z = rotation;
  return m;
}
// Elliptical sections along a curved centreline, smoothly interpolated.
function loft(parent, sections, material, samples = 44, sides = 28) {
  const path = new THREE.CatmullRomCurve3(sections.map((s) => V(s[0], s[1], s[2])));
  const radii = new THREE.CatmullRomCurve3(sections.map((s) => V(s[3], s[4], 0)));
  const positions = [],
    indices = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples,
      centre = path.getPoint(t),
      tangent = path.getTangent(t).normalize();
    const normal = V(-tangent.y, tangent.x, 0).normalize();
    if (normal.lengthSq() < 0.01) normal.set(0, 1, 0);
    const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    const r = radii.getPoint(t);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const p = centre
        .clone()
        .addScaledVector(normal, Math.cos(a) * Math.max(0.005, r.x))
        .addScaledVector(binormal, Math.sin(a) * Math.max(0.005, r.y));
      positions.push(p.x, p.y, p.z);
      if (i < samples && j < sides) {
        const k = i * (sides + 1) + j,
          next = k + sides + 1;
        indices.push(k, k + 1, next, k + 1, next + 1, next);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return addMesh(parent, geo, material);
}
function tube(parent, points, radius, material, steps = 20) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)));
  return addMesh(parent, new THREE.TubeGeometry(curve, steps, radius, 6, false), material);
}
function segment(parent, a, b, top, bottom, material) {
  const mesh = addMesh(parent, new THREE.CylinderGeometry(bottom, top, 1, 16), material);
  placeSegment(mesh, V(...a), V(...b));
  return mesh;
}
function placeSegment(mesh, a, b) {
  const diff = b.clone().sub(a);
  mesh.position.copy(a).addScaledVector(diff, 0.5);
  mesh.scale.y = diff.length() * 1.06;
  mesh.quaternion.setFromUnitVectors(yAxis, diff.normalize());
}
function makeLeg(group, front, side) {
  const x = front ? 0.77 : -0.91,
    z = side * 0.265;
  const hip = V(x, 1.64, z);
  const a = front ? [x + 0.035, 1.04, z] : [x + 0.24, 1.04, z];
  const b = front ? [x - 0.025, 0.69, z] : [x - 0.23, 0.67, z];
  const c = [x + 0.02, 0.19, z];
  // Musculature overlaps the trunk, then narrows toward the joints.
  const muscle = ell(
    group,
    [x + (front ? 0 : -0.06), 1.52, z],
    front ? [0.24, 0.43, 0.18] : [0.31, 0.45, 0.21],
    coat,
    front ? -0.09 : -0.24,
  );
  const upper = segment(group, hip.toArray(), a, front ? 0.17 : 0.21, 0.105, coat);
  const knee = ell(group, a, [0.108, 0.12, 0.105], coat);
  const mid = segment(group, a, b, 0.1, 0.07, coatDark);
  const hock = ell(group, b, [0.075, 0.095, 0.076], coatDark);
  const shin = segment(group, b, c, 0.069, 0.047, coatDark);
  const fetlock = ell(group, c, [0.073, 0.078, 0.069], coatDark);
  const hoof = addMesh(group, new THREE.CylinderGeometry(0.081, 0.106, 0.16, 16), dark);
  hoof.scale.x = 1.26;
  return {
    hip,
    a: V(...a),
    b: V(...b),
    c: V(...c),
    muscle,
    upper,
    knee,
    mid,
    hock,
    shin,
    fetlock,
    hoof,
    front,
    side,
  };
}
function horseModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // Barrel, withers, croup and breast follow a continuous surface.
  loft(
    body,
    [
      [-1.4, 1.66, 0, 0.02, 0.02],
      [-1.22, 1.66, 0, 0.38, 0.31],
      [-0.89, 1.64, 0, 0.49, 0.39],
      [-0.35, 1.61, 0, 0.48, 0.42],
      [0.18, 1.65, 0, 0.47, 0.39],
      [0.64, 1.72, 0, 0.49, 0.33],
      [0.95, 1.71, 0, 0.34, 0.27],
      [1.13, 1.77, 0, 0.02, 0.02],
    ],
    coat,
  );
  // The head and neck share a pivot to permit subtle independent movement.
  const neckRoot = new THREE.Group();
  neckRoot.position.set(0.65, 1.8, 0);
  body.add(neckRoot);
  const neck = new THREE.Group();
  neck.position.set(-0.65, -1.8, 0);
  neckRoot.add(neck);
  loft(
    neck,
    [
      [0.48, 1.56, 0, 0.08, 0.04],
      [0.68, 1.84, 0, 0.37, 0.28],
      [0.89, 2.12, 0, 0.34, 0.23],
      [1.13, 2.41, 0, 0.25, 0.17],
      [1.4, 2.56, 0, 0.17, 0.14],
      [1.55, 2.57, 0, 0.07, 0.075],
    ],
    coat,
  );
  // Long equine head profile: forehead, cheek, jaw, muzzle and nostrils.
  loft(
    neck,
    [
      [1.4, 2.62, 0, 0.09, 0.1],
      [1.56, 2.52, 0, 0.23, 0.17],
      [1.75, 2.43, 0, 0.2, 0.145],
      [1.92, 2.29, 0, 0.15, 0.12],
      [2.1, 2.16, 0, 0.12, 0.14],
      [2.23, 2.13, 0, 0.065, 0.095],
      [2.27, 2.13, 0, 0.01, 0.01],
    ],
    coat,
  );
  ell(neck, [2.13, 2.14, 0], [0.155, 0.107, 0.145], muzzleMat, -0.26);
  ell(neck, [1.7, 2.34, 0], [0.2, 0.14, 0.135], coatDark, -0.65);
  // Tapered, slightly splayed ears and darker inner surfaces.
  for (const side of [-1, 1]) {
    loft(
      neck,
      [
        [1.48, 2.65, side * 0.095, 0.062, 0.041],
        [1.47, 2.82, side * 0.14, 0.065, 0.035],
        [1.52, 2.95, side * 0.17, 0.009, 0.009],
      ],
      coatDark,
      18,
      14,
    );
    ell(neck, [1.49, 2.82, side * 0.157], [0.036, 0.095, 0.022], muzzleMat, -0.15);
    ell(neck, [1.66, 2.53, side * 0.142], [0.071, 0.054, 0.034], coatDark, -0.45);
    ell(neck, [1.695, 2.535, side * 0.158], [0.043, 0.034, 0.022], eyeMat, -0.3);
    ell(neck, [1.71, 2.548, side * 0.175], [0.011, 0.011, 0.008], gleam);
    ell(neck, [2.17, 2.16, side * 0.123], [0.039, 0.027, 0.019], dark, 0.28);
    tube(
      neck,
      [
        [2.2, 2.09, side * 0.085],
        [2.13, 2.079, side * 0.125],
        [2.04, 2.102, side * 0.119],
      ],
      0.008,
      dark,
      12,
    );
  }
  // Slender cream blaze, a small mark rather than a copied character design.
  loft(
    neck,
    [
      [1.65, 2.695, 0, 0.015, 0.036],
      [1.82, 2.55, 0, 0.015, 0.038],
      [1.98, 2.41, 0, 0.009, 0.026],
      [2.03, 2.34, 0, 0.004, 0.014],
    ],
    ivory,
    22,
    10,
  );
  // Loose mane locks along the crest. Each tapered lock has a distinct curve.
  for (let i = 0; i < 20; i++) {
    const t = i / 19,
      x = 1.38 - 0.94 * t,
      y = 2.76 - 0.5 * t;
    const spread = 0.16 + 0.1 * t;
    loft(
      neck,
      [
        [x, y, 0.01, 0.045, 0.065],
        [x - 0.06, y - 0.12, spread * 0.6, 0.05, 0.055],
        [x - 0.14, y - 0.3 - 0.05 * Math.sin(i), spread, 0.025, 0.026],
        [x - 0.19, y - 0.39, spread + 0.015, 0.004, 0.004],
      ],
      i % 4 === 0 ? maneMat : ivory,
      14,
      10,
    );
  }
  loft(
    neck,
    [
      [1.5, 2.78, 0, 0.03, 0.08],
      [1.63, 2.7, 0.02, 0.035, 0.065],
      [1.82, 2.53, 0.04, 0.016, 0.038],
      [1.88, 2.47, 0.04, 0.004, 0.006],
    ],
    maneMat,
    20,
    14,
  );
  const tail = new THREE.Group();
  tail.position.set(-1.22, 1.84, 0);
  body.add(tail);
  loft(
    tail,
    [
      [0, 0, 0, 0.09, 0.08],
      [-0.22, -0.11, 0, 0.1, 0.095],
      [-0.39, -0.39, 0, 0.13, 0.11],
      [-0.4, -0.79, 0.055, 0.105, 0.095],
      [-0.51, -1.15, 0.08, 0.045, 0.05],
      [-0.6, -1.27, 0.1, 0.004, 0.004],
    ],
    maneMat,
    36,
    22,
  );
  for (let i = 0; i < 9; i++) {
    const z = (i - 4) * 0.023;
    loft(
      tail,
      [
        [-0.12, -0.06, z, 0.023, 0.025],
        [-0.36, -0.34, z * 1.6, 0.023, 0.027],
        [-0.42, -0.78, z * 1.4 + 0.045, 0.018, 0.02],
        [-0.55 - (i % 3) * 0.025, -1.19 - 0.025 * (i % 3), z + 0.08, 0.004, 0.004],
      ],
      i % 3 ? ivory : maneMat,
      24,
      8,
    );
  }
  // A travel blanket draped over the horse, with original stitched trim.
  const clothMat = teal.clone();
  clothMat.side = THREE.DoubleSide;
  const positions = [],
    indices = [];
  const surface = (u, v) => {
    const a = (v - 0.5) * 2.1;
    return V(
      -0.53 + u * 1.03,
      1.64 + 0.51 * Math.cos(a) - 0.02 * Math.sin(u * Math.PI),
      0.445 * Math.sin(a),
    );
  };
  const cols = 18,
    rows = 32;
  for (let i = 0; i <= cols; i++)
    for (let j = 0; j <= rows; j++) {
      const p = surface(i / cols, j / rows);
      positions.push(p.x, p.y, p.z);
      if (i < cols && j < rows) {
        const k = i * (rows + 1) + j,
          n = k + rows + 1;
        indices.push(k, n, k + 1, k + 1, n, n + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  addMesh(body, g, clothMat);
  for (const u of [0, 1]) {
    const pts = Array.from({ length: 16 }, (_, i) => surface(u, i / 15).toArray());
    tube(body, pts, 0.015, gold);
  }
  for (const v of [0, 1]) {
    tube(
      body,
      Array.from({ length: 14 }, (_, i) => surface(i / 13, v).toArray()),
      0.017,
      gold,
    );
    const side = v === 0 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const x = -0.3 + i * 0.25,
        y = 1.91,
        z = side * 0.413;
      tube(
        body,
        [
          [x - 0.065, y, z],
          [x, y + 0.062, z * 0.93],
          [x + 0.065, y, z],
          [x, y - 0.062, z * 1.03],
          [x - 0.065, y, z],
        ],
        0.011,
        gold,
        16,
      );
    }
  }
  ell(body, [-0.1, 2.17, 0], [0.41, 0.075, 0.27], leather);
  ell(body, [0.25, 2.22, 0], [0.09, 0.13, 0.2], leather, -0.18);
  ell(body, [-0.47, 2.2, 0], [0.09, 0.11, 0.25], leather, 0.1);
  for (const side of [-1, 1]) {
    tube(
      body,
      [
        [-0.05, 2.16, side * 0.12],
        [-0.07, 1.83, side * 0.44],
        [-0.07, 1.35, side * 0.46],
      ],
      0.026,
      leather,
    );
    tube(
      body,
      [
        [-0.07, 1.34, side * 0.46],
        [-0.15, 1.21, side * 0.49],
        [-0.15, 1.12, side * 0.52],
        [0.02, 1.12, side * 0.52],
        [0.06, 1.21, side * 0.49],
        [-0.07, 1.34, side * 0.46],
      ],
      0.018,
      gold,
    );
    // Fine halter and reins.
    tube(
      neck,
      [
        [1.49, 2.68, side * 0.12],
        [1.55, 2.47, side * 0.17],
        [1.68, 2.34, side * 0.135],
        [2.07, 2.2, side * 0.13],
        [2.09, 2.11, side * 0.125],
      ],
      0.014,
      leather,
    );
    tube(
      neck,
      [
        [2.09, 2.19, side * 0.13],
        [2.13, 2.24, 0],
        [2.09, 2.19, -side * 0.13],
      ],
      0.014,
      leather,
    );
    ell(neck, [2.08, 2.16, side * 0.14], [0.043, 0.043, 0.014], gold);
  }
  const legs = [
    makeLeg(body, true, -1),
    makeLeg(body, true, 1),
    makeLeg(body, false, -1),
    makeLeg(body, false, 1),
  ];
  return { root, body, neckRoot, tail, legs };
}
export const radius = 7;
export const gaits = {
  idle: { frequency: 0, stride: 0, stance: 1, height: 0 },
  walk: { frequency: 0.94, stride: 1.42, stance: 0.61, height: 0.17 },
  trot: { frequency: 1.46, stride: 2.12, stance: 0.45, height: 0.27 },
};

// The horse faces local +X. A planted hoof traces the inverse of the
// body's arc, so it stays fixed on the trail even on the inside of a turn.
export function stepPose(leg, cycle, gait) {
  const { stride, stance, height } = gaits[gait];
  const offset =
    gait === "trot"
      ? leg.front === (leg.side === 1)
        ? 0
        : 0.5
      : (leg.front ? 0 : 0.25) + (leg.side === 1 ? 0.5 : 0);
  const phase = (cycle + offset) % 1;
  const swing = phase > stance ? (phase - stance) / (1 - stance) : 0;
  const progress = swing * swing * (3 - 2 * swing);
  const angle = (stride * (stance / 2 - phase + progress)) / radius;
  const lift = height * Math.sin(Math.PI * swing) ** 2;
  const foot = leg.c.clone();
  foot.z += radius;
  foot.applyAxisAngle(yAxis, angle);
  foot.z -= radius;
  foot.y += lift;
  return { foot, lift, swing };
}
function animateHorse(horse, time, gait, reduced) {
  const moving = gait !== "idle";
  const cycle = time * gaits[gait].frequency;
  const t = cycle * Math.PI * 2;
  const bounce = moving
    ? (gait === "trot" ? 0.055 : 0.022) * Math.sin(2 * t)
    : reduced
      ? 0
      : 0.008 * Math.sin(time * 1.6);
  horse.body.position.y = bounce;
  horse.neckRoot.rotation.z = moving
    ? 0.035 * Math.sin(t)
    : reduced
      ? 0
      : 0.014 * Math.sin(time * 1.4);
  horse.tail.rotation.y = reduced && !moving ? 0 : 0.1 * Math.sin(time * 1.9);
  for (const l of horse.legs) {
    const { foot, lift, swing } = stepPose(l, cycle, gait);
    const stride = foot.x - l.c.x;
    foot.y -= bounce;
    const a = l.a.clone().add(V(stride * 0.42 + lift * 0.55, lift * 0.28, 0));
    const b = l.b.clone().add(V(stride * 0.76 + lift * (l.front ? 0.55 : -0.5), lift * 0.56, 0));
    placeSegment(l.upper, l.hip, a);
    l.knee.position.copy(a);
    placeSegment(l.mid, a, b);
    l.hock.position.copy(b);
    placeSegment(l.shin, b, foot);
    l.fetlock.position.copy(foot);
    l.hoof.position.copy(foot).add(V(0.025, -0.1, 0));
    l.hoof.rotation.z = -0.18 * Math.sin(Math.PI * swing) ** 2;
  }
}
function random(seed = 42) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function groundHeight(x, z) {
  return (
    (Math.sin(x * 0.39) * Math.cos(z * 0.33) * 0.35 + Math.sin(z * 0.15 + x * 0.1) * 0.35) *
    Math.min(1, Math.max(0, (Math.abs(Math.hypot(x, z) - radius) - 2.2) / 6))
  );
}
function landscape(scene) {
  const rand = random(3619);
  const groundMat = mat(0x68784a, 0.98, { vertexColors: true });
  const ground = new THREE.PlaneGeometry(90, 90, 200, 200);
  ground.rotateX(-Math.PI / 2);
  const gp = ground.attributes.position,
    colors = [];
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i),
      z = gp.getZ(i);
    gp.setY(i, groundHeight(x, z));
    const patch = 0.5 + 0.5 * Math.sin(x * 0.49) * Math.sin(z * 0.56);
    const c = new THREE.Color().setHSL(
      0.23 + patch * 0.055 + rand() * 0.015,
      0.31 + patch * 0.13,
      0.18 + patch * 0.065 + rand() * 0.04,
    );
    const edge = Math.abs(Math.hypot(x, z) - radius);
    c.lerp(new THREE.Color(0xb69b6b), 0.82 * (1 - THREE.MathUtils.smoothstep(edge, 0.45, 1.28)));
    colors.push(c.r, c.g, c.b);
  }
  ground.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  groundMat.color.set(0xffffff);
  addMesh(scene, ground, groundMat, V(0, 0, 0)).castShadow = false;
  // Layers of a distant mountain range, irregular and distinct from any game map.
  for (let layer = 0; layer < 3; layer++) {
    const band = new THREE.Group();
    scene.add(band);
    const m = mat([0x829e92, 0x678879, 0x536e61][layer], 1);
    for (let i = 0; i < 13; i++) {
      const radius = 36 - layer * 6,
        theta = (i / 13) * Math.PI * 2 + layer * 0.23;
      const h = 3 + rand() * 5.5 - layer;
      const geo = new THREE.PlaneGeometry(13, 11, 15, 13);
      geo.rotateX(-Math.PI / 2);
      const attr = geo.attributes.position;
      for (let j = 0; j < attr.count; j++) {
        const x = attr.getX(j) / 6.5,
          z = attr.getZ(j) / 5.5;
        const peak = Math.max(0, 1 - Math.pow(Math.hypot(x * 1.04, z * 0.9), 0.84));
        const ridge = 1 + 0.19 * Math.sin(x * 13 + z * 4) + 0.13 * Math.cos(z * 11 - x * 5);
        attr.setY(j, h * peak * ridge);
      }
      geo.computeVertexNormals();
      const mesh = addMesh(
        band,
        geo,
        m,
        V(Math.cos(theta) * radius, -0.6, Math.sin(theta) * radius),
        false,
      );
      mesh.scale.z = 0.8 + rand() * 0.8;
      mesh.rotation.y = rand() * 6.28;
    }
  }
  // Scattered tufted grasses with gentle palette variation.
  const grassGeo = new THREE.ConeGeometry(0.037, 0.37, 3);
  const grass = new THREE.InstancedMesh(grassGeo, mat(0xffffff, 1), 3200);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (let i = 0; i < grass.count; i++) {
    const a = rand() * Math.PI * 2,
      r = 2.6 + Math.sqrt(rand()) * 15;
    if (Math.abs(r - radius) < 1.06) continue;
    dummy.position.set(
      Math.cos(a) * r,
      groundHeight(Math.cos(a) * r, Math.sin(a) * r) + 0.1 + rand() * 0.05,
      Math.sin(a) * r,
    );
    dummy.rotation.set((rand() - 0.5) * 0.5, rand() * 6.28, (rand() - 0.5) * 0.48);
    const scale = 0.45 + rand() * 1.1;
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    grass.setMatrixAt(n, dummy.matrix);
    grass.setColorAt(
      n,
      new THREE.Color().setHSL(0.2 + rand() * 0.085, 0.29 + rand() * 0.18, 0.19 + rand() * 0.14),
    );
    n++;
  }
  grass.count = n;
  grass.instanceMatrix.needsUpdate = true;
  grass.instanceColor.needsUpdate = true;
  scene.add(grass);
  const rockMat = mat(0x7d8170, 1);
  for (let i = 0; i < 27; i++) {
    const a = rand() * 6.28,
      r = 3.5 + rand() * 14;
    if (Math.abs(r - radius) < 2.1) continue;
    const rock = addMesh(
      scene,
      new THREE.DodecahedronGeometry(0.15 + rand() * 0.45, 0),
      rockMat,
      V(Math.cos(a) * r, groundHeight(Math.cos(a) * r, Math.sin(a) * r) + 0.03, Math.sin(a) * r),
      false,
    );
    rock.scale.set(1.0, 0.55 + rand() * 0.8, 0.8 + rand());
    rock.rotation.set(rand(), rand() * 6.28, rand());
  }
  const trunk = mat(0x514b36),
    pine = mat(0x3e604e),
    pineLight = mat(0x4e745b);
  for (let i = 0; i < 24; i++) {
    const a = rand() * 6.28,
      r = i % 4 === 0 ? 1 + rand() * 2 : 16 + rand() * 5,
      h = 2 + rand() * 2.2;
    const tree = new THREE.Group();
    tree.position.set(
      Math.cos(a) * r,
      groundHeight(Math.cos(a) * r, Math.sin(a) * r),
      Math.sin(a) * r,
    );
    scene.add(tree);
    addMesh(
      tree,
      new THREE.CylinderGeometry(0.06, 0.13, h * 0.9, 8),
      trunk,
      V(0, h * 0.45, 0),
      false,
    );
    for (let j = 0; j < 3; j++)
      addMesh(
        tree,
        new THREE.ConeGeometry(h * (0.29 - j * 0.055), h * 0.59, 9),
        j % 2 ? pineLight : pine,
        V(0, h * (0.43 + j * 0.22), 0),
        false,
      );
  }
  // An old, unmarked stone waymarker and low stone ring provide visual texture.
  const marker = addMesh(
    scene,
    new THREE.BoxGeometry(0.38, 1.06, 0.29),
    rockMat,
    V(-3.9, 0.48, -2.5),
    false,
  );
  marker.rotation.z = 0.16;
  addMesh(
    scene,
    new THREE.DodecahedronGeometry(0.45, 0),
    rockMat,
    V(-3.9, 0.08, -2.5),
    false,
  ).scale.y = 0.45;
}
function createHorseRenderer() {
  // Use the browser's preferred GPU, then try without multisampling if necessary.
  // Explicitly request WebGL 2 so missing graphics support is distinguishable from
  // a JavaScript or scene initialization error.
  let contextCreated = false;
  let lastError;
  for (const antialias of [true, false]) {
    const canvas = document.createElement("canvas");
    const options = { antialias, alpha: false, powerPreference: "default" };
    let context;
    try {
      context = canvas.getContext("webgl2", options);
      if (!context) continue;
      contextCreated = true;
      return new THREE.WebGLRenderer({ canvas, context, ...options });
    } catch (error) {
      lastError = error;
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }
  if (contextCreated) throw lastError;
  const error = new Error("Unable to create a WebGL 2 rendering context.", { cause: lastError });
  error.name = "HorseWebGLUnavailableError";
  throw error;
}

export async function startHorse() {
  const viewport = document.querySelector("#horse-viewport"),
    host = document.querySelector("#horse-canvas"),
    status = document.querySelector("#horse-status");
  const controlsPanel = document.querySelector("#horse-controls");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb0c3b4);
  scene.fog = new THREE.Fog(0xb0c3b4, 11, 45);
  const skyUniforms = {
    top: { value: new THREE.Color(0x7da8ba) },
    horizon: { value: new THREE.Color(0xe4d9b8) },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 worldPos;void main(){worldPos=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec3 worldPos;uniform vec3 top;uniform vec3 horizon;void main(){float h=smoothstep(-0.02,0.72,normalize(worldPos).y);gl_FragColor=vec4(mix(horizon,top,h),1.0);
    #include <colorspace_fragment>
    }`,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(65, 24, 16), skyMat);
  scene.add(skyDome);
  const renderer = createHorseRenderer();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-label", "Interactive 3D horse in a fantasy meadow");
  renderer.domElement.setAttribute("role", "img");
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  const initial = V(4.0, 2.7, 5.7),
    target = V(0.22, 1.38, 0);
  camera.position.copy(initial);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.minDistance = 4.5;
  controls.maxDistance = 13;
  controls.maxPolarAngle = Math.PI / 2 - 0.035;
  controls.update();
  const hemi = new THREE.HemisphereLight(0xffefdc, 0x526540, 2.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdfac, 3.5);
  sun.position.set(5, 8, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -4.7,
    right: 4.7,
    top: 4.7,
    bottom: -4.7,
    near: 0.3,
    far: 25,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00015;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe8e0, 0.65);
  fill.position.set(-4, 3, -4);
  scene.add(fill);
  landscape(scene);
  const horse = horseModel();
  scene.add(horse.root, sun.target);
  const sunlight = sun.position.clone();
  const centre = V(0, 0, radius);
  let heading = 0;
  function follow(turn, reset = false) {
    const offset = reset
      ? initial.clone().sub(target)
      : camera.position.clone().sub(controls.target);
    heading = (heading + turn) % (Math.PI * 2);
    horse.root.position.copy(centre).applyAxisAngle(yAxis, heading);
    horse.root.rotation.y = heading;
    controls.target.copy(target).applyAxisAngle(yAxis, heading).add(horse.root.position);
    camera.position
      .copy(offset)
      .applyAxisAngle(yAxis, reset ? heading : turn)
      .add(controls.target);
    camera.lookAt(controls.target);
    sun.target.position.copy(horse.root.position);
    sun.position.copy(sunlight).add(sun.target.position);
    skyDome.position.copy(horse.root.position);
  }
  follow(0, true);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  controls.addEventListener("change", () => renderer.render(scene, camera));
  let gait = "idle",
    time = 0,
    last = performance.now(),
    visible = true,
    frame = 0,
    stopped = false;
  function fit() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    // Keep every part of the horse in frame on a narrow phone.
    camera.fov = camera.aspect < 1.4 ? 53 : 39;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }
  function buttonState(selector, value, key) {
    document
      .querySelectorAll(selector)
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[key] === value)));
  }
  document.querySelectorAll("[data-gait]").forEach((b) =>
    b.addEventListener("click", () => {
      gait = b.dataset.gait;
      buttonState("[data-gait]", gait, "gait");
      time = 0;
      viewport.dataset.gait = gait;
      animateHorse(horse, 0, gait, reduced);
      renderer.render(scene, camera);
    }),
  );
  document.querySelectorAll("[data-light]").forEach((b) =>
    b.addEventListener("click", () => {
      const dusk = b.dataset.light === "dusk";
      buttonState("[data-light]", b.dataset.light, "light");
      const sky = dusk ? 0xb58a7b : 0xb0c3b4;
      scene.background.set(sky);
      skyUniforms.top.value.set(dusk ? 0x56628d : 0x7da8ba);
      skyUniforms.horizon.value.set(dusk ? 0xf0b584 : 0xe4d9b8);
      scene.fog.color.set(sky);
      hemi.color.set(dusk ? 0x96a6cf : 0xffefdc);
      hemi.intensity = dusk ? 1.4 : 2.25;
      sun.color.set(dusk ? 0xffa15c : 0xffdfac);
      sun.intensity = dusk ? 2.55 : 3.5;
      sunlight.set(dusk ? 6 : 5, dusk ? 3 : 8, dusk ? -5 : 4);
      sun.position.copy(sunlight).add(sun.target.position);
      viewport.dataset.light = b.dataset.light;
      renderer.render(scene, camera);
    }),
  );
  document.querySelectorAll("[data-camera]").forEach((b) =>
    b.addEventListener("click", () => {
      const action = b.dataset.camera;
      if (action === "reset") {
        follow(0, true);
      } else {
        const delta = camera.position.clone().sub(controls.target);
        if (action === "left" || action === "right")
          delta.applyAxisAngle(yAxis, action === "left" ? 0.28 : -0.28);
        else
          delta.setLength(
            THREE.MathUtils.clamp(
              delta.length() * (action === "zoom-in" ? 0.82 : 1.22),
              controls.minDistance,
              controls.maxDistance,
            ),
          );
        camera.position.copy(controls.target).add(delta);
      }
      controls.update();
      renderer.render(scene, camera);
    }),
  );
  const resize = new ResizeObserver(fit);
  resize.observe(host);
  const observer = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
  });
  observer.observe(viewport);
  function loop(now) {
    if (stopped) return;
    const elapsed = now - last;
    if (elapsed >= 40) {
      last = now;
      if (visible && !document.hidden && (gait !== "idle" || !reduced)) {
        const dt = Math.min(elapsed / 1000, 0.12);
        time += dt;
        if (gait !== "idle") {
          const { frequency, stride } = gaits[gait];
          follow((dt * frequency * stride) / radius);
        }
        animateHorse(horse, time, gait, reduced);
        renderer.render(scene, camera);
      }
    }
    frame = requestAnimationFrame(loop);
  }
  renderer.domElement.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      viewport.dataset.state = "fallback";
      viewport.dataset.error = "context-lost";
      status.textContent = "The 3D renderer was interrupted. Reload the page to try again.";
      const launch = document.querySelector("#horse-launch");
      launch.textContent = "Reload page";
      launch.disabled = false;
      controlsPanel.hidden = true;
      host.replaceChildren();
    },
    { once: true },
  );
  animateHorse(horse, 0, "idle", true);
  fit();
  frame = requestAnimationFrame(loop);
  viewport.dataset.state = "ready";
  viewport.dataset.gait = "idle";
  viewport.dataset.light = "day";
  status.textContent = "";
  controlsPanel.hidden = false;
}
