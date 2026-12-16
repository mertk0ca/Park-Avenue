// ---------- Geometri yardımcıları: her parça metre ölçüsünde, malzemeye göre birleştirilir ----------
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _a = V3(), _b = V3(), _c = V3(), _n = V3();
let uvSeed = 1;
// Metre bazlı kutu izdüşümü; g = damar ekseni (0:x 1:y 2:z)
function boxUV(geo, g = -1, shift = true) {
  const p = geo.attributes.position.array, n = p.length / 3, uv = new Float32Array(n * 2);
  uvSeed = (uvSeed * 16807) % 2147483647; const ou = shift ? (uvSeed % 997) / 331 : 0, ov = shift ? (uvSeed % 1013) / 293 : 0;
  for (let i = 0; i < n; i += 3) {
    _a.fromArray(p, i * 3); _b.fromArray(p, i * 3 + 3).sub(_a); _c.fromArray(p, i * 3 + 6).sub(_a); _n.crossVectors(_b, _c);
    const X = Math.abs(_n.x), Y = Math.abs(_n.y), Z = Math.abs(_n.z), ax = X > Y && X > Z ? 0 : Y > Z ? 1 : 2;
    let U, V; if (ax === 0) { U = 2; V = 1; } else if (ax === 1) { U = 0; V = 2; } else { U = 0; V = 1; }
    if (g >= 0 && g !== ax && V !== g) { const t = U; U = V; V = t; }
    for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = p[(i + k) * 3 + U] + ou; uv[(i + k) * 2 + 1] = p[(i + k) * 3 + V] + ov; }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
function smoothGeo(geo) { // köşeleri kaynaştır, yumuşak normal
  geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = BGU.mergeVertices(geo, 1e-5); geo.computeVertexNormals(); return geo;
}
function softBox(w, h, d, r = .05, bulge = 0, wr = .003) {
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const seg = s => clamp(Math.ceil(s / .16) * 2 + 4, 6, 14), sy = h < .3 ? 6 : 8, g = new THREE.BoxGeometry(2, 2, 2, seg(w), sy, seg(d)), p = g.attributes.position, hs = [w / 2, h / 2, d / 2], N = [seg(w) / 2, sy / 2, seg(d) / 2];
  const o = uvSeed % 100;
  for (let i = 0; i < p.count; i++) {
    const s = [p.getX(i), p.getY(i), p.getZ(i)], inn = [0, 0, 0], del = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const a = Math.abs(s[k]), sg = Math.sign(s[k]), th = Math.max(1e-6, 1 - 3 / N[k]); if (a <= th) inn[k] = sg * a / th * (hs[k] - r); else { inn[k] = sg * (hs[k] - r); del[k] = sg * (a - th) / (1 - th); } }
    const L = Math.hypot(...del) || 1, q = inn.map((v, k) => v + del[k] / L * r), X = q[0] / hs[0], Z = q[2] / hs[2], Y = q[1] / hs[1];
    if (bulge) q[1] += Math.max(0, Y) * bulge * (1 - X ** 4) * (1 - Z ** 4);
    if (wr) { const n = (fbm(q[0] * 7 + o, q[2] * 7 + q[1] * 5 + o, 999, 999, 3) - .5) * wr * 4; q[0] += del[0] * n; q[1] += (Y > 0 ? 1 : 0) * n; q[2] += del[2] * n; }
    p.setXYZ(i, ...q);
  }
  return smoothGeo(g);
}
const yastikYer = (u, v, w, h) => [u * w / 2 * (1 - .05 * (1 - v * v)), v * h / 2 * (1 - .05 * (1 - u * u)) - Math.max(0, v) ** 3 * h * .06 * Math.exp(-u * u * 6)]; // kenar hafif içe, üst ortası çökük
function pillowGeo(w, h, t) {
  const mk = s => { const g = new THREE.PlaneGeometry(2, 2, 14, 14), p = g.attributes.position, o = uvSeed % 50; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), [X, Y] = yastikYer(u, v, w, h), e = Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), .36), n = (fbm(u * 3 + o, v * 3 + s * 5, 99, 99, 3) - .5) * .16; p.setXYZ(i, X, Y, s * t / 2 * e * (1 + n) * (1 - .16 * Math.exp(-u * u * 9) * Math.max(0, v))); } if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } } return g; };
  return smoothGeo(BGU.mergeGeometries([mk(1), mk(-1)]));
}
// Yatak / masa üstü örtü: x yanlardan, +z ayak ucundan sarkar, -z sarkmaz
function drapeGeo(w, d, drop, { puff = .03, amp = .02, fold = 16, front = true, back = false, wr = .02 } = {}) {
  const hw = w / 2, hd = d / 2, nx = 44, nz = 44, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, R = .05, o = uvSeed % 60;
  const f = ex => ex <= 0 ? [0, 0] : ex < R * 1.57 ? [R * Math.sin(ex / R), R * (1 - Math.cos(ex / R))] : [R, R + ex - R * 1.57];
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) * 2 * (hw - R + drop), zmin = -hd + (back ? R - drop : 0), zmax = hd + (front ? drop - R : 0), t = lerp(zmin, zmax, p.getY(i) + .5);
    const ex = Math.abs(s) - (hw - R), ez = t > 0 ? (front ? t - (hd - R) : 0) : back ? -t - (hd - R) : 0, sx = Math.sign(s), sz = Math.sign(t);
    const [ox, dx] = f(ex), [oz, dz] = f(ez), dn = Math.max(dx, dz), k = clamp(dn / drop);
    const ix = clamp(s, -hw + R, hw - R), iz = ez > 0 ? sz * (hd - R) : t;
    const wx = ex > 0 ? (Math.sin(t * fold + o) + .5 * Math.sin(t * fold * 2.3 + o)) * amp * k : 0, wz = ez > 0 ? (Math.sin(s * fold + o) + .5 * Math.sin(s * fold * 2.3)) * amp * k : 0;
    const X = ix / hw, Z = iz / hd, y = puff * (1 - X ** 6) * (1 - Math.abs(Z) ** 8) + (fbm(ix * 4 + o, iz * 4 + o, 999, 999, 4) - .5) * wr * 2 * (1 - k);
    p.setXYZ(i, ix + sx * (ox + wx + k * .015), y - dn, iz + sz * (oz + wz));
  }
  const q = smoothGeo(g); const n = q.attributes.normal; let sy = 0; for (let i = 0; i < n.count; i++) sy += n.getY(i);
  if (sy < 0) { const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } q.computeVertexNormals(); }
  return q;
}
// Kavisli koltuk kabuğu: -a..a yay (arka -z), yükseklik h(θ)
function tubGeo(r, t, a, h, y0 = 0, sq = 1) {
  const N = 32, M = 12, pos = [], idx = [], ct = t / 2;
  for (let i = 0; i <= N; i++) {
    const th = lerp(-a, a, i / N), H = h(Math.abs(th) / a), end = Math.min(1, Math.min(i, N - i) / 1.5 + .55);
    for (let j = 0; j < M; j++) { const q = j / M * 6.2832, c = Math.cos(q), s = Math.sin(q), e = .45, sx = Math.sign(c) * Math.pow(Math.abs(c), e) * ct * end, sy = Math.sign(s) * Math.pow(Math.abs(s), e * .8) * H / 2 * (end * .25 + .75); const R = r + sx; pos.push(Math.sin(th) * R * sq, y0 + H / 2 + sy, -Math.cos(th) * R); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const A = i * M + j, B = i * M + (j + 1) % M, C = A + M, D = B + M; idx.push(A, B, C, B, D, C); }
  for (const i of [0, N]) { const b = pos.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < M; j++) { const k = (i * M + j) * 3; x += pos[k] / M; y += pos[k + 1] / M; z += pos[k + 2] / M; } pos.push(x, y, z); for (let j = 0; j < M; j++) { const A = i * M + j, B = i * M + (j + 1) % M; i ? idx.push(A, B, b) : idx.push(B, A, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // dış yüz normallerini doğrula
  const m = (Math.floor(N / 2) * M) * 3, nn = g.attributes.normal.array; if (nn[m + 2] * pos[m + 2] < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
function curtainGeo(w, h, waves, amp) {
  const nx = waves * 8, g = new THREE.PlaneGeometry(w, h, nx, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + .5, v = p.getY(i) / h + .5, q = u * waves * 6.2832, k = 1 + (1 - v) * .35; p.setZ(i, (Math.sin(q) + .25 * Math.sin(q * 2.1 + 1)) * amp * k); p.setX(i, p.getX(i) + Math.cos(q) * amp * .35 * (1 - v)); }
  return smoothGeo(g);
}
function leafGeo(L, W, bend = .3, fold = .15) {
  const g = new THREE.PlaneGeometry(1, 1, 2, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, t = p.getY(i) + .5, w = Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, .001, .999), .8)), .8) * W / 2; p.setXYZ(i, u * w, t * L * (1 - bend * t * .25), Math.abs(u) * w * fold * 2 - bend * L * t * t); }
  g.computeVertexNormals(); return g;
}
const shapeBlob = (rx, rz, s, n = 40) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = 1 + .11 * Math.sin(a * 2 + s) + .07 * Math.sin(a * 3 + s * 2); pts.push(new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * rz * k)); } const sh = new THREE.Shape(); sh.setFromPoints(new THREE.SplineCurve([...pts, pts[0]]).getPoints(90)); return sh; };
const shapeRR = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };

// Pahlı kutu: 44 üçgen; yuvarlak kenar hissi yüz normallerinin pah boyunca yumuşamasından gelir
function pahKutu(w, h, d, r) {
  const H_ = [w / 2, h / 2, d / 2], P = [], N = [], v = (s, ax) => s.map((q, k) => q * (k === ax ? H_[k] : H_[k] - r)), nr = (s, ax) => [0, 1, 2].map(k => k === ax ? s[k] : 0);
  const tri = (...t) => { const [a, b, c] = t.map(x => x[0]), u = b.map((q, k) => q - a[k]), w_ = c.map((q, k) => q - a[k]), n = [u[1] * w_[2] - u[2] * w_[1], u[2] * w_[0] - u[0] * w_[2], u[0] * w_[1] - u[1] * w_[0]], m = a.map((q, k) => q + b[k] + c[k]); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) t.reverse(); for (const [p, q] of t) { P.push(...p); N.push(...q); } };
  const dort = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); }, C = (s, ax) => [v(s, ax), nr(s, ax)];
  for (let ax = 0; ax < 3; ax++) { const b = (ax + 1) % 3, c = (ax + 2) % 3; for (const s of [-1, 1]) { const q = (i, j) => { const k = [0, 0, 0]; k[ax] = s; k[b] = i; k[c] = j; return C(k, ax); }; dort(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)); }
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const q = (e, f) => { const k = [0, 0, 0]; k[ax] = e; k[b] = i; k[c] = j; return C(k, f); }; dort(q(-1, b), q(1, b), q(1, c), q(-1, c)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(C([x, y, z], 0), C([x, y, z], 1), C([x, y, z], 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
const YOK = new Set(['glow', 'glowH', 'blob']); // ışık lekesi taklitleri: gerçek ışık hesabı var, çizilmez
const ISIKLI = new Set(['emSpot', 'emStrip', 'emSoft', 'emW', 'emStair', 'emLamba', 'shade']);

class Kit {
  constructor() { this.main = new Map(); this.ceil = new Map(); this.cur = this.main; this.m = new THREE.Matrix4(); this.r = rng(99); this.mirrors = []; this.reps = new Map(); this.lam = []; this.kove = null; this.kut = null; this.kutle = []; }
  // aynı eşya birden çok kez geçiyorsa tek geometri + GPU instancing
  rep(ad, fn) { if (!this.reps.has(ad)) { const k = new Kit(); fn(k); this.reps.set(ad, { k, m: [], ust: this.cur === this.ceil }); } this.reps.get(ad).m.push(this.m.clone()); }
  at(x, y, z, ry, fn, s = 1) { const o = this.m.clone(); this.m.multiply(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(s, s, s))); fn(); this.m = o; }
  rot(x, y, z, rx, ry, rz, fn) { const o = this.m.clone(); this.m.multiply(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(1, 1, 1))); fn(); this.m = o; }
  hang(fn) { const o = this.cur; this.cur = this.ceil; fn(); this.cur = o; } // tavana asılı parçalar (kuşbakışında gizlenir)
  add(role, geo, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, g = -1, keep = false} = {}) {
    if (YOK.has(role)) return;
    if (role === 'mirror') { this.mirrors.push({ geo, m: new THREE.Matrix4().multiplyMatrices(this.m, new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(1, 1, 1))) }); return; }
    if (geo.index) geo = geo.toNonIndexed();
    if (!keep) boxUV(geo, g);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.m, new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(1, 1, 1))));
    if (this.kut) { geo.computeBoundingBox(); this.kut.union(geo.boundingBox); }
    if (ISIKLI.has(role)) { geo.computeBoundingBox(); this.lam.push({ role, c: geo.boundingBox.getCenter(V3()), s: geo.boundingBox.getSize(V3()), kove: this.kove }); }
    if (!this.cur.has(role)) this.cur.set(role, []); this.cur.get(role).push(geo);
  }
  // y = alt kot
  box(role, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const r = Math.min(o.r ?? .005, w / 2.01, h / 2.01, d / 2.01), g = r < .001 ? new THREE.BoxGeometry(w, h, d) : r < .03 ? pahKutu(w, h, d, r) : new RoundedBoxGeometry(w, h, d, 2, r);
    this.add(role, g, x, y + h / 2, z, { ...o, g: o.g ?? (w >= h && w >= d ? 0 : h >= d ? 1 : 2) });
  }
  soft(role, w, h, d, x, y, z, o = {}) { this.add(role, softBox(w, h, d, o.r ?? .05, o.b ?? 0, o.wr ?? .003), x, y + h / 2, z, o); }
  cyl(role, rt, rb, h, x = 0, y = 0, z = 0, o = {}) { this.add(role, new THREE.CylinderGeometry(rt, rb, h, o.s ?? 24, 1, o.open ?? false), x, y + h / 2, z, { g: 1, ...o }); }
  sph(role, r, x, y, z, o = {}) { const g = new THREE.SphereGeometry(r, o.s ?? 24, o.s2 ?? 16); if (o.sy) g.scale(1, o.sy, 1); this.add(role, g, x, y, z, o); }
  lathe(role, pts, x, y, z, o = {}) { this.add(role, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.s ?? 32), x, y, z, o); }
  tube(role, pts, r, o = {}) { this.add(role, new THREE.TubeGeometry(o.line ? new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), o.closed, 'catmullrom', .01) : new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), o.closed), o.n ?? Math.max(8, pts.length * 6), r, o.s ?? 10, o.closed ?? false), 0, 0, 0, o); }
  rod(role, a, b, r, r2 = r, s = 12) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r2, r, L, s); boxUV(g.index ? (g.copy(g.toNonIndexed()), g) : g, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); this.add(role, g, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, { keep: true }); }
  ext(role, shape, h, x, y, z, o = {}) { const b = o.bev ?? .006, g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 16 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); this.add(role, g, x, y, z, o); }
  quad(role, w, h, x, y, z, o = {}) { this.add(role, new THREE.PlaneGeometry(w, h), x, y, z, { keep: true, ...o }); }
  blob(w, d, x = 0, z = 0, y = .006) { const g = new THREE.PlaneGeometry(w * 1.3, d * 1.3); g.rotateX(-Math.PI / 2); this.add('blob', g, x, y, z, { keep: true }); }
  build(M, { keepRole = false } = {}) {
    const root = new THREE.Group(); root.userData.ceil = new THREE.Group(); root.add(root.userData.ceil);
    for (const [map, grp] of [[this.main, root], [this.ceil, root.userData.ceil]]) for (const [role, list] of map) {
      const mat = M[role]; if (!mat) { console.warn('Malzeme yok:', role); continue; }
      const me = new THREE.Mesh(BGU.mergeGeometries(list), mat); list.forEach(g => g.dispose());
      const tr = mat.transparent; me.castShadow = !tr && !mat.userData.noCast; me.receiveShadow = role !== 'blob'; me.userData.noAO = tr || mat.userData.noAO; me.matrixAutoUpdate = false;
      if (role === 'blob') me.renderOrder = -1; if (keepRole) me.userData.role = role; if (/^(leafA|leafB|dry|bark)$/.test(role)) me.userData.noAO = true; /* ince yaprak duvara dumanlı leke düşürmez */ grp.add(me);
    }
    for (const { k, m, ust } of this.reps.values()) { const g = k.build(M, { keepRole }), al = []; g.traverse(o => { if (o.isMesh) al.push(o); }); for (const o of al) { const q = new THREE.InstancedMesh(o.geometry, o.material, m.length); m.forEach((x, i) => q.setMatrixAt(i, x)); q.castShadow = o.castShadow; q.receiveShadow = o.receiveShadow; Object.assign(q.userData, o.userData); q.matrixAutoUpdate = false; q.computeBoundingSphere(); (ust ? root.userData.ceil : root).add(q); } }
    this.reps.clear(); this.main.clear(); this.ceil.clear(); return root;
  }
}
