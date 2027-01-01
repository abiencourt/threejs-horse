import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const R = new T.WebGLRenderer({ antialias: true }),
  s = new T.Scene(),
  cam = new T.PerspectiveCamera(33, 1, 0.05, 60);
document.body.prepend(R.domElement);
const gl = R.getContext(),
  info = gl.getExtension("WEBGL_debug_renderer_info"),
  software = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
const controls = new OrbitControls(cam, R.domElement);
controls.enablePan = false;
controls.minAzimuthAngle = -0.76;
controls.maxAzimuthAngle = 2.31;
controls.minPolarAngle = 0.65;
controls.maxPolarAngle = 1.64;
const { sin, cos, PI, pow } = Math,
  V = (...a) => new T.Vector3(...a),
  C = (c) => new T.Color(c);
let seed = 258;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function group(p, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  p.add(a);
  a.position.set(x, y, z);
  return a;
}
function mat(c, roughness = 0.85) {
  return new T.MeshStandardMaterial({ color: c, roughness });
}
function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  let a = new T.Mesh(geo, c.isMaterial ? c : mat(c));
  p.add(a);
  a.position.set(x, y, z);
  return a;
}
let sphere = new T.SphereGeometry(1, 36, 24);
function oval(p, c, x, y, z, w, h, d) {
  let a = mesh(p, sphere, c, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
function tube(p, c, r, ...pts) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a))), 20, r, 9), c);
}
function box(p, c, x, y, z, w, h, d) {
  return mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z);
}
function map(size, fn) {
  let a = document.createElement("canvas");
  a.width = a.height = size;
  fn(a.getContext("2d"), size);
  let t = new T.CanvasTexture(a);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const radial = map(128, (g) => {
  let grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let [n, v] of [
    [0, 1],
    [0.35, 0.49],
    [1, 0],
  ])
    grad.addColorStop(n, "rgba(255,255,255," + v + ")");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
});
function shadow(x, z, w, d, a) {
  let m = mesh(
    s,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: radial,
      color: 0x160805,
      transparent: true,
      opacity: a,
      depthWrite: false,
    }),
    x,
    0.009,
    z,
  );
  m.rotation.x = -PI / 2;
}
const biscuit = 0xad805e,
  honey = 0xc69974,
  cream = 0xffecd0,
  toast = 0x76513a,
  white = 0xfff8ea,
  red = 0xb51026,
  green = 0x006347,
  black = 0x191115;
// Groomed tapered locks. Roots sampled on a local ellipsoid or a custom surface.
const hair = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 1,
});
hair.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <normal_fragment_begin>",
    T.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""),
  );
};
function fur(p, c, x, y, z, w, h, d, len, n, flow, custom) {
  if (!custom) oval(p, c, x, y, z, w, h, d);
  let pos = [],
    col = [],
    nor = [],
    idx = [];
  for (let i = 0; i < n; i++) {
    let a = rand() * 6.283,
      b = rand() * 2 - 1,
      k = Math.sqrt(1 - b * b),
      u = k * cos(a),
      v = k * sin(a);
    let root = V(x + w * u, y + h * b, z + d * v),
      normal = V(u / w, b / h, v / d).normalize();
    if (custom) {
      [root, normal] = custom(i);
    }
    let dir = flow ? flow(u, b, v, root) : V(0.25 * u, -1, 0.16 * v);
    let noise = () => rand() - 0.5;
    let L = len * (0.55 + rand() * 0.78);
    let side = V(noise(), noise(), noise())
      .cross(dir)
      .normalize()
      .multiplyScalar(0.0017 + rand() * 0.003);
    let color = C(typeof c === "function" ? c(root) : c).multiplyScalar(0.58 + rand() * 0.8);
    dir
      .normalize()
      .addScaledVector(normal, Math.max(0, -dir.normalize().dot(normal)))
      .add(V(noise(), noise(), noise()).multiplyScalar(0.38))
      .multiplyScalar(L);
    let mid = root
      .clone()
      .addScaledVector(normal, L * 0.33)
      .addScaledVector(dir, 0.48);
    let end = root
      .clone()
      .addScaledVector(normal, L * 0.31)
      .add(dir);
    for (let [pt, scale, l] of [
      [root, -1, 0.56],
      [root, 1, 0.56],
      [mid, -0.62, 0.92],
      [mid, 0.62, 0.92],
      [end, 0, 1.22],
    ]) {
      pos.push(...pt.clone().addScaledVector(side, scale).toArray());
      nor.push(...normal.toArray());
      col.push(...color.clone().multiplyScalar(l).toArray());
    }
    let j = i * 5;
    idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3, j + 2, j + 3, j + 4);
  }
  let g = new T.BufferGeometry();
  for (let [key, arr] of [
    ["position", pos],
    ["color", col],
    ["normal", nor],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(arr, 3));
  g.setIndex(idx);
  if (software) g.setDrawRange(0, 9 * Math.floor(n * 0.33));
  mesh(p, g, hair);
}
const body = group(s, 0, 1.17, 0),
  head = group(body, 0, 0.61, 0.94),
  tail = group(body, 0, 0.21, -1.03);
const knit = mat(red);
knit.bumpMap = map(256, (g) => {
  g.fillStyle = "#444";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 8)
    for (let j = 0; j <= 256; j += 12) {
      g.strokeStyle = "#bbb";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(i, j - 6);
      g.lineTo(i + 4, j);
      g.lineTo(i + 8, j - 6);
      g.stroke();
    }
});
knit.bumpScale = 0.003;
knit.bumpMap.repeat.set(6, 3);
function suit(start, end, m) {
  let g = new T.CylinderGeometry(1, 1, 1, 72, 48, true),
    a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let t = start + (end - start) * (a.getY(i) + 0.5),
      r =
        0.453 +
        0.062 * cos(t * 4.6 - 0.4) +
        0.011 * sin(19 * t + 2 * a.getX(i)) +
        (m === knit ? 0 : 0.012);
    a.setXYZ(i, a.getX(i) * r, a.getZ(i) * (r + 0.07) + 0.055 * t, 0.81 - 1.82 * t);
  }
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  mesh(body, g, m);
}
suit(0, 1, knit);
suit(0.526, 0.608, mat(black));
function fleece(z, w, h, y, r) {
  let q = group(body, 0, y, z);
  mesh(q, new T.TorusGeometry(w, r, 14, 72), white).scale.y = h / w;
  fur(q, white, 0, 0, 0, 1, 1, 1, 0.037, 7400, null, () => {
    let a = rand() * 6.28,
      b = rand() * 6.28,
      N = V(cos(a) * cos(b), sin(a) * cos(b), sin(b));
    return [V(w * cos(a), h * sin(a), 0).addScaledVector(N, r), N];
  });
}
fleece(0.8, 0.49, 0.56, 0.01, 0.093);
fleece(-1, 0.43, 0.49, 0.06, 0.062);
fur(body, cream, 0, -0.015, 0.82, 0.427, 0.52, 0.33, 0.071, 5100);
fur(body, biscuit, 0, 0.065, -0.96, 0.417, 0.465, 0.302, 0.073, 4300);
for (let i = 0; i < 10; i++) {
  let a = i * 0.225;
  fur(
    tail,
    i > 7 ? honey : biscuit,
    0,
    0.395 * sin(a) + 0.045 * i,
    -0.37 * sin(a + 0.1),
    0.101 - i * 0.005,
    0.12,
    0.099 - i * 0.004,
    0.097,
    500,
    () => V(0, 1, -cos(a)),
  );
}
const gloss = mat(0x100b09, 0.19),
  spark = new T.MeshBasicMaterial({ color: 0xfff8e6 });
fur(head, biscuit, 0, 0.025, 0, 0.48, 0.485, 0.405, 0.065, 10500, (u, b, v) =>
  V(u * 0.62, b > 0.53 ? 0.68 : -1, 0.07),
);
fur(head, cream, 0, -0.302, 0.303, 0.228, 0.121, 0.211, 0.075, 3600);
oval(head, black, 0, -0.234, 0.414, 0.234, 0.048, 0.172);
let eyes = [],
  ears = [];
for (let j of [-1, 1]) {
  let ear = group(head, j * 0.299, 0.361, -0.06);
  ears.push(ear);
  ear.rotation.z = j * (j === 1 ? 0.05 : -0.16);
  // Folded ear with rounded ridge and tapered tip
  const surface = (a, t) => {
    let r = 0.194 * pow(1 - t, 0.56),
      N = V(j * cos(a), 0, sin(a));
    return [
      V(
        j * (0.055 + 0.239 * t + r * cos(a)),
        0.105 + 0.078 * sin(PI * t) - 0.347 * t * t,
        0.022 + 0.19 * t + 0.08 * sin(a) * (1 - t),
      ),
      N,
    ];
  };
  let geo = new T.BufferGeometry(),
    pts = [],
    ind = [];
  for (let i = 0; i <= 30; i++)
    for (let k = 0; k <= 32; k++) {
      pts.push(...surface((k * PI) / 16, i / 30)[0].toArray());
      let l = i * 33 + k;
      if (i * k) ind.push(l - 34, l - 1, l, l, l - 33, l - 34);
    }
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setIndex(ind);
  geo.computeVertexNormals();
  let leather = mat(toast);
  leather.side = T.DoubleSide;
  mesh(ear, geo, leather);
  fur(
    ear,
    (r) => (r.y > 0.09 ? biscuit : toast),
    0,
    0,
    0,
    1,
    1,
    1,
    0.1,
    3300,
    () => V(j * 0.73, -0.84, 0.25),
    () => surface(rand() * 6.28, rand()),
  );
  let eye = group(head, j * 0.207, 0.091, 0.392);
  eyes.push(eye);
  eye.rotation.y = j * 0.27;
  oval(eye, black, 0, 0, 0, 0.108, 0.094, 0.067);
  oval(eye, mat(0x492715, 0.28), 0, 0, 0.024, 0.085, 0.081, 0.059);
  oval(eye, gloss, 0, 0.006, 0.049, 0.068, 0.071, 0.042);
  oval(eye, spark, -0.026, 0.036, 0.087, 0.017, 0.013, 0.007);
  oval(eye, spark, 0.024, 0.017, 0.091, 0.006, 0.006, 0.004);
  fur(head, honey, j * 0.21, 0.219, 0.332, 0.162, 0.065, 0.063, 0.064, 1500, () =>
    V(j, -0.41, 0.2),
  );
  fur(head, honey, j * 0.127, -0.13, 0.428, 0.162, 0.109, 0.162, 0.071, 3600, (u, b) =>
    V(j * 0.64 + 0.38 * u, -0.82 + 0.53 * b, 0.28),
  );
  for (let i = 0; i < 13; i++)
    tube(
      head,
      i % 3 ? biscuit : cream,
      0.0011,
      [j * 0.155, -0.099, 0.561],
      [j * (0.26 + rand() * 0.05), -0.12 + rand() * 0.07, 0.605],
      [j * (0.33 + rand() * 0.112), -0.22 + rand() * 0.144, 0.58],
    );
  let x = j * 0.308,
    z = 0.654 + j * 0.079;
  fur(s, honey, x, 0.617, z, 0.122, 0.434, 0.136, 0.065, 2100);
  fur(s, cream, x, 0.868, z, 0.167, 0.293, 0.177, 0.07, 1400);
  let sock = group(s, x, 0, z);
  sock.rotation.y = j * 0.19;
  oval(sock, green, 0, 0.199, 0, 0.125, 0.176, 0.126);
  mesh(sock, new T.CylinderGeometry(0.13, 0.131, 0.071, 44), red, 0, 0.31, 0);
  oval(sock, white, 0, 0.098, 0.067, 0.145, 0.096, 0.219);
  oval(sock, 0xac7245, 0, 0.155, 0.132, 0.113, 0.09, 0.11);
  for (let e of [-1, 1]) {
    oval(sock, black, e * 0.045, 0.19, 0.228, 0.014, 0.014, 0.014);
    tube(
      sock,
      toast,
      0.012,
      [e * 0.058, 0.21, 0.17],
      [e * 0.091, 0.254, 0.14],
      [e * 0.082, 0.28, 0.14],
    );
  }
  oval(sock, red, 0, 0.156, 0.25, 0.034, 0.033, 0.033);
  shadow(x, z + 0.075, 0.52, 0.76, 0.98);
  let hind = group(s, j * 0.305, 0, -0.844 - j * 0.06);
  fur(hind, biscuit, 0, 0.799, 0.018, 0.182, 0.33, 0.25, 0.055, 2100);
  let calf = group(hind, 0, 0.49, -0.072);
  calf.rotation.x = 0.56;
  fur(calf, biscuit, 0, 0, 0, 0.117, 0.263, 0.127, 0.054, 1400);
  fur(hind, honey, 0, 0.239, -0.154, 0.093, 0.194, 0.096, 0.048, 1100);
  fur(hind, honey, 0, 0.093, -0.095, 0.123, 0.082, 0.17, 0.036, 1150);
  shadow(hind.position.x, hind.position.z - 0.08, 0.5, 0.66, 0.97);
}
fur(head, honey, 0, 0.021, 0.371, 0.12, 0.182, 0.113, 0.047, 1750, () => V(0, -1, 0.4));
let nose = mat(0x191416, 0.45);
nose.bumpMap = map(128, (g) => {
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = rand() < 0.5 ? "white" : "gray";
    g.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
});
nose.bumpScale = 0.001;
oval(head, nose, 0, -0.041, 0.59, 0.131, 0.093, 0.083);
oval(head, nose, 0, -0.083, 0.603, 0.089, 0.073, 0.065);
for (let j of [-1, 1])
  oval(head, 0x050304, j * 0.068, -0.057, 0.654, 0.034, 0.026, 0.014).rotation.z = j * 0.53;
shadow(0, 0, 2.4, 4, 0.79);
s.background = C(0x142824);
s.fog = new T.FogExp2(0x241811, 0.047);
s.add(new T.HemisphereLight(0xfff4ea, 0xecc4b2, 1.22));
function light(x, y, z, c, i) {
  let l = new T.DirectionalLight(c, i);
  l.position.set(x, y, z);
  s.add(l);
}
light(-3, 6, 4, 0xffe6bf, 1.77);
light(2, 3, -4, 0xffdca1, 2.15);
light(5, 2, 2, 0xc3deff, 0.74);
const carpet = map(1024, (g, N) => {
  g.fillStyle = "#802733";
  g.fillRect(0, 0, N, N);
  for (let r = 508; r > 0; r -= 6) {
    g.strokeStyle =
      r > 410 ? ["#cb9355", "#362628", "#b45741", "#233835"][r % 5] || "#e4ae72" : "#992f38";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(512, 512, r, 0, 7);
    g.stroke();
  }
  g.translate(512, 512);
  for (let i = 0; i < 64; i++) {
    g.rotate(PI / 32);
    for (let r of [397, 450, 485]) {
      g.fillStyle = "#e1b580";
      g.beginPath();
      g.moveTo(r - 14, 0);
      g.lineTo(r, 10);
      g.lineTo(r + 14, 0);
      g.lineTo(r, -10);
      g.fill();
    }
  }
  for (let i = 0; i < 100000; i++) {
    g.fillStyle = rand() < 0.5 ? "#ffdead26" : "#10030538";
    g.fillRect(rand() * 1024 - 512, rand() * 1024 - 512, 2, 2);
  }
});
let rug = mat(0xffffff);
rug.map = carpet;
mesh(s, new T.CircleGeometry(2.42, 128), rug, 0, 0.005, 0).rotation.x = -PI / 2;
for (let i = -16; i <= 16; i++)
  box(s, i % 2 ? 0x593224 : 0x603829, i * 0.5, -0.056, 0, 0.496, 0.11, 16);
for (let i = 0; i < 4; i++) {
  let wall = group(s);
  wall.rotation.y = (i * PI) / 2;
  wall.userData.side = i;
  box(wall, 0x0b302b, 0, 3, -6, 12, 6, 0.1);
  for (let k = -6; k <= 6; k++) box(wall, 0x224038, k, 1, -5.91, 0.052, 2, 0.07);
  for (let y of [0.13, 1.96, 2.05]) box(wall, 0x755035, 0, y, -5.9, 12, 0.071, 0.18);
}
const gold = mat(0xe4a338, 0.28),
  ruby = mat(0xa30917, 0.22);
sphere = new T.SphereGeometry(1, 10, 7);
function bulb(x, y, z, r) {
  oval(s, spark, x, y, z, r, r, r);
  let a = new T.Sprite(
    new T.SpriteMaterial({
      map: radial,
      color: 0xff9a32,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  a.position.set(x, y, z);
  a.scale.setScalar(8 * r);
  s.add(a);
}
for (let i = 0; i < 51; i++) {
  let a = i * 0.23 - 5.8;
  bulb(a, 2.8 + 0.28 * cos(a * 1.6), -5.63, 0.042);
}
function tree(x, z, H) {
  let p = group(s, x, 0, z);
  for (let j = 0; j < 9; j++) {
    let y = H * (0.07 + j * 0.095),
      w = (H - y) * 0.34;
    mesh(p, new T.ConeGeometry(w, H * 0.29, 32), 0x0b3421, 0, y + H * 0.145, 0);
    for (let i = 0; i < 40; i++) {
      let a = i * 2.4,
        r = w * (0.71 + rand() * 0.21);
      let b = oval(
        p,
        i % 2 ? 0x17402b : 0x103823,
        r * cos(a),
        y + 0.08,
        r * sin(a),
        0.12,
        0.34,
        0.12,
      );
      b.quaternion.setFromUnitVectors(V(0, 1, 0), V(cos(a), -0.69, sin(a)).normalize());
    }
    for (let i = 0; i < 19; i++) {
      let a = i * 2.4 + j,
        r = w + 0.123;
      if (i % 3) bulb(x + r * cos(a), y + 0.05, z + r * sin(a), 0.035 + rand() * 0.022);
      else oval(p, i % 2 ? gold : ruby, r * cos(a), y, r * sin(a), 0.111, 0.128, 0.111);
    }
  }
  shadow(x, z, 3, 3, 0.9);
}
tree(-3.81, -1.28, 4.36);
for (let i = 0; i < 6; i++) {
  let x = -2.95 + rand() * 1.25,
    z = -1.24 + rand() * 1.95,
    h = 0.29 + rand() * 0.41,
    p = group(s, x, 0, z);
  p.rotation.y = rand();
  box(p, [red, 0x154734, 0xe8c69b][i % 3], 0, h / 2, 0, 0.6, h, 0.58);
  box(p, gold, 0, h / 2, 0, 0.083, h + 0.01, 0.59);
  box(p, gold, 0, h / 2, 0, 0.61, h + 0.015, 0.076);
  for (let j of [-1, 1])
    mesh(p, new T.TorusGeometry(0.065, 0.017, 8, 24), gold, 0.067 * j, h + 0.071, 0).rotation.z =
      j * 0.41;
  shadow(x, z, 1.5, 1.5, 0.9);
}
box(s, new T.MeshBasicMaterial({ color: 0x33526a }), 0.65, 2.43, -5.78, 4, 4, 0.1);
for (let i = 0; i < 5; i++) {
  box(s, 0x502f1e, i - 1.35, 2.43, -5.64, 0.083, 4, 0.15);
  box(s, 0x502f1e, 0.65, 0.43 + i, -5.64, 4, 0.078, 0.15);
}
let flakes = [];
for (let i = 0; i < 270; i++) flakes.push(rand() * 4 - 1.35, rand() * 4 + 0.43, -5.71);
let snow = new T.BufferGeometry(),
  f = new T.Float32BufferAttribute(flakes, 3);
snow.setAttribute("position", f);
s.add(
  new T.Points(
    snow,
    new T.PointsMaterial({
      color: 0xfafaff,
      size: 0.049,
      map: radial,
      transparent: true,
    }),
  ),
);
function reset() {
  let aspect = innerWidth / innerHeight;
  cam.fov = Math.max(33, (2 * Math.atan(0.211 / aspect) * 180) / PI);
  cam.aspect = aspect;
  cam.updateProjectionMatrix();
  R.setPixelRatio(software ? 0.81 : Math.min(1.75, devicePixelRatio));
  R.setSize(innerWidth, innerHeight);
  controls.target.set(0, innerHeight < 600 ? 0.86 : 1.03, 0.16);
  cam.position
    .copy(controls.target)
    .addScaledVector(V(0.52, 0.208, 0.83).normalize(), innerHeight < 600 ? 7.04 : 6.93);
  controls.maxDistance = 7.1;
  controls.minDistance = 2.92;
  controls.update();
}
reset();
window.addEventListener("resize", () => {
  reset();
  if (paused) render(performance.now());
});
const $ = (q) => document.querySelector(q);
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
  time = 0,
  last = 0,
  started = -9;
function label() {
  $("#pause").textContent = paused ? "Play" : "Pause";
}
label();
$("#pause").onclick = () => {
  paused = !paused;
  label();
};
$("#call").onclick = () => {
  paused = false;
  started = time;
  label();
};
$("#reset").onclick = reset;
function render(ms) {
  let dt = Math.min(0.15, (ms - last) / 1000);
  last = ms;
  if (!paused) {
    time += dt;
    for (let i = 0; i < f.count; i++) {
      let y = f.getY(i) - dt * (0.24 + (i % 7) * 0.044);
      f.setY(i, y < 0.43 ? 4.43 : y);
    }
    f.needsUpdate = true;
  }
  let t = time,
    u = t - started,
    q = Math.min(1, Math.max(0, u * 5), Math.max(0, (3.2 - u) * 1.5));
  body.scale.y = 1 + 0.009 * sin(t * 3);
  head.rotation.set(
    -0.12 + 0.029 * sin(t * 2) - q * 0.1,
    0.42 + 0.074 * sin(t * 1.12) + q * 0.16,
    0.052 + 0.026 * sin(t) + q * 0.345,
  );
  eyes.forEach((e) => (e.scale.y = Math.min(1, 0.045 + Math.abs((t % 4.8) - 3) * 10)));
  ears.forEach((e, i) => (e.rotation.x = q * (0.36 + i * 0.1) + 0.038 * sin(t * 3 + i)));
  tail.rotation.z = 0.31 * sin(4 * t) + q * 0.62 * sin(15 * u);
  for (const w of s.children)
    if (w.userData.side !== undefined)
      w.visible = cam.position.clone().applyAxisAngle(V(0, 1, 0), -w.rotation.y).z > -5.76;
  R.render(s, cam);
}
let running = false;
R.setAnimationLoop((ms) => {
  if ((!paused || running) && (!software || ms - last > 100)) {
    render(ms);
    running = !paused;
  }
});
controls.addEventListener("change", () => {
  if (paused) render(performance.now());
});
render(0);
$("nav").style.display = "inline-flex";
$("#hint").textContent = "Drag to look around  ·  Scroll or pinch to zoom";
