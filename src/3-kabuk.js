// ---------- Yapı kabuğu: 2D plandan ölçeklenen duvar, döşeme, kapı, pencere, merdiven ----------
// x: planda sağ, z: planda aşağı (pencere cephesi), y: yükseklik. Birim: metre.
const H = 2.70, F2 = 3.0, W = 13.36, D = 8.03;
const COL = [[], []]; // kat başına çarpışma dikdörtgenleri
const DOORS = [], STEPS = [], ANAHTAR = [];
const RISE = F2 / 17;

function buildShell() {
  const g = { low: new Kit(), slab: new Kit(), up: new Kit(), roof: new Kit(), kes0: new Kit(), kes1: new Kit() };
  let K, Y, L;
  const face = (x0, x1, y0, y1, z0, z1, r) => { // her yüz ayrı rol alabilir
    const b = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); b.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (r.yp === null && y1 === Y + H && (K === g.low || K === g.up)) { const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0); q.rotateX(-Math.PI / 2); (L ? g.kes1 : g.kes0).add('kesit', q, (x0 + x1) / 2, y1 + .002, (z0 + z1) / 2, { keep: true }); } // kuşbakışında duvarların kesit yüzeyi
    const P = b.attributes.position.array, N = b.attributes.normal.array, names = ['xp', 'xn', 'yp', 'yn', 'zp', 'zn'];
    for (let f = 0; f < 6; f++) { const role = names[f] in r ? r[names[f]] : r.all; if (!role) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P.slice(f * 18, f * 18 + 18), 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N.slice(f * 18, f * 18 + 18), 3)); boxUV(q, -1, false); K.add(role, q, 0, 0, 0, { keep: true }); }
  };
  const tiled = r => r === 'tile' || r === 'wcWall';
  const block = (x0, x1, z0, z1, r, sk = 1) => {
    face(x0, x1, Y, Y + H, z0, z1, { all: 'wall', yp: null, yn: null, ...r }); COL[L].push([x0, x1, z0, z1]);
    if (!sk) return; const s = .012, q = k => !tiled(r[k] ?? 'wall');
    if (sk & 1 && q('zp')) K.box('trim', x1 - x0 + (q('xp') ? s : 0), .08, s, (x0 + x1) / 2, Y, z1 + s / 2, { r: .003 });
    if (sk & 2 && q('xp')) K.box('trim', s, .08, z1 - z0 + s, x1 + s / 2, Y, (z0 + z1) / 2 + s / 2, { r: .003 });
    if (sk & 4 && q('xn')) K.box('trim', s, .08, z1 - z0 + s, x0 - s / 2, Y, (z0 + z1) / 2 + s / 2, { r: .003 });
    if (sk & 8 && q('zn')) K.box('trim', x1 - x0 + 2 * s, .08, s, (x0 + x1) / 2, Y, z0 - s / 2, { r: .003 });
  };
  // ax 'x': duvar x boyunca uzanır (z=c). n/p: negatif / pozitif yüz rolü
  const wall = (ax, c, a0, a1, t, n = 'wall', p = 'wall', ops = [], cap = true) => {
    if (ax === 'z' && a1 === D) a1 = D - .004; /* cephe yüzeyiyle çakışmasın */ const X = ax === 'x', put = (u0, u1, y0, y1) => {
      const e = { all: 'wall', [X ? 'zn' : 'xn']: n, [X ? 'zp' : 'xp']: p }; if (y0 === Y) e.yn = null; if (y1 === Y + H) e.yp = null;
      X ? face(u0, u1, y0, y1, c - t / 2, c + t / 2, e) : face(c - t / 2, c + t / 2, y0, y1, u0, u1, e);
      if (y0 === Y) {
        COL[L].push(X ? [u0, u1, c - t / 2, c + t / 2] : [c - t / 2, c + t / 2, u0, u1]);
        if (y1 > Y + .5) for (const [role, s] of [[n, -1], [p, 1]]) if (role && !tiled(role) && role !== 'facade') { const o = c + s * (t / 2 + .006); X ? K.box('trim', u1 - u0, .08, .012, (u0 + u1) / 2, Y, o, { r: .003 }) : K.box('trim', .012, .08, u1 - u0, o, Y, (u0 + u1) / 2, { r: .003 }); }
      }
    };
    let a = a0; for (const o of [...ops].sort((p, q) => p[0] - q[0])) { if (o[0] > a) put(a, o[0], Y, Y + H); if (o[2] > 0) put(o[0], o[1], Y, Y + o[2]); if (o[3] < H) put(o[0], o[1], Y + o[3], Y + H); a = o[1]; }
    if (a < a1) put(a, a1, Y, Y + H);
  };
  const DH = 2.1, d = (a, b) => [a, b, 0, DH];
  // kapı: menteşe tarafı h (a ya da b), açılış yönü s (+/-)
  const door = (ax, c, a, b, t, hinge, dir, opt = {}) => {
    const X = ax === 'x', w = b - a, cs = .065, dp = .017;
    for (const s of [-1, 1]) { const o = c + s * (t / 2 + dp / 2), q = (u, ww, y, hh) => X ? K.box('door', ww, hh, dp, u, Y + y, o, { r: .003, g: hh > ww ? 1 : 0 }) : K.box('door', dp, hh, ww, o, Y + y, u, { r: .003, g: hh > ww ? 1 : 2 }); q(a - cs / 2 + .01, cs, 0, DH + cs - .01); q(b + cs / 2 - .01, cs, 0, DH + cs - .01); q((a + b) / 2, w, DH - .01, cs); }
    const j = (u, ww, y, hh) => X ? K.box('door', ww, hh, t, u, Y + y, c, { r: 0, g: 1 }) : K.box('door', t, hh, ww, c, Y + y, u, { r: 0, g: 1 }); j(a + .008, .016, 0, DH); j(b - .008, .016, 0, DH); j((a + b) / 2, w, DH - .016, .016);
    // kanat (yerel: menteşe orijinde, +x yönünde uzanır)
    const k = new Kit(), lw = w - .04; k.box('wood', lw, DH - .03, .04, lw / 2, .008, 0, { r: .003, g: 1 });
    if (!opt.entry) for (const s of [-1, 1]) k.box('metal', .006, DH - .03, .002, lw - .17, .008, s * .0205, { r: 0 }); for (const y of [.25, 1.05, 1.85]) k.cyl('metal', .008, .008, .09, -.004, y, dir > 0 ? .024 : -.024, { s: 12 }); if (!opt.entry) k.box('dark', lw - .1, .012, .012, lw / 2, .0, 0, { r: 0 }); const uc = hinge === a ? b + .16 : a - .16; ANAHTAR.push({ K, ax, u: uc, c, t, Y, L });
    if (opt.entry) k.rod('metal', [lw - .06, .55, .075], [lw - .06, 1.75, .075], .013); if (opt.entry) for (const y of [.65, 1.65]) k.rod('metal', [lw - .06, y, .02], [lw - .06, y, .075], .008); if (opt.entry) for (let i = 0; i < 5; i++) k.box('metal', lw - .16, .008, .004, lw / 2, .35 + i * .35, .021, { r: 0 });
    for (const s of [-1, 1]) { k.cyl('metal', .024, .024, .008, lw - .06, 1.0, s * .024, { s: 20 }); k.rod('metal', [lw - .06, 1.0, s * .02], [lw - .06, 1.0, s * .058], .009); k.rod('metal', [lw - .055, 1.0, s * .056], [lw - .185, 1.0, s * .056], .0085); }
    const pv = new THREE.Group(); pv.position.set(X ? hinge : c, Y, X ? c : hinge);
    const toB = (hinge === a) ? 1 : -1; // kapalıyken yerel +x'in dünya yönü
    const closed = X ? (toB > 0 ? 0 : Math.PI) : (toB > 0 ? -Math.PI / 2 : Math.PI / 2);
    // açıkken yön: dir
    const open = X ? (dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
    let del = open - closed; while (del > Math.PI) del -= 2 * Math.PI; while (del < -Math.PI) del += 2 * Math.PI;
    if (X) pv.position.x += toB * .02; else pv.position.z += toB * .02;
    pv.rotation.y = closed; DOORS.push({ pv, kit: k, closed, del, c: X ? V3((a + b) / 2, Y, c) : V3(c, Y, (a + b) / 2), t: 0, level: L, entry: !!opt.entry });
  };
  // pencere z=c cephesinde
  const win = (a, b, y0, y1, n = 2, slide = false) => {
    const c = D - .10, w = b - a, f = .05, y = Y + y0, h = y1 - y0; PENC.push([a, b, Y + y0, Y + y1]);
    K.box('frame', w, f, .07, (a + b) / 2, y, c, { r: .004 }); K.box('frame', w, f, .07, (a + b) / 2, y + h - f, c, { r: .004 }); K.box('frame', f, h, .07, a + f / 2, y, c, { r: .004 }); K.box('frame', f, h, .07, b - f / 2, y, c, { r: .004 });
    const p = (w - 2 * f) / n, K0 = K; for (let i = 0; i < n; i++) { const K = slide && !i ? new Kit() : K0; if (K !== K0) { DOORS.push({ pv: new THREE.Group(), kit: K, closed: 0, del: 0, kay: p - .05, c: V3(a + f + p / 2, Y, c), t: 0, level: L, entry: false }); for (const s of [-1, 1]) K.box('metal', .02, .34, .022, a + f + .03, y + .9, c - .018 + s * .029, { r: .004 }); } /* soldaki kanat bahçeye açılır */ const x = a + f + p * (i + .5), zz = c + (slide ? (i % 2 ? .018 : -.018) : 0), e = .042, ov = slide ? .02 : 0; for (const s of [-1, 1]) K.box('frame', e, h - 2 * f, .035, x + s * (p / 2 + ov - e / 2), y + f, zz, { r: .004 }); K.box('frame', p, e, .035, x, y + f, zz, { r: .004 }); K.box('frame', p, e, .035, x, y + h - f - e, zz, { r: .004 }); K.quad('winGlass', p - e, h - 2 * f - e, x, y + h / 2, zz); }
    if (!slide) K.box('metal', .018, .12, .03, a + f + p + .035, y + (y0 ? h * .35 : 1.0), c - .035, { r: .004 });
    if (y0) K.box('sill', w + .05, .03, .115, (a + b) / 2, y - .024, 7.9, { r: .006 });
  };
  const floor = (role, x0, x1, z0, z1, y = .002) => { const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0); q.rotateX(-Math.PI / 2); q.translate((x0 + x1) / 2, Y + y, (z0 + z1) / 2); const n = q.toNonIndexed(); boxUV(n, -1, false); K.add(role, n, 0, 0, 0, { keep: true }); };

  // ===== GİRİŞ KATI =====
  K = g.low; Y = 0; L = 0;
  block(0, 1.29, 0, 1.13, { xp: 'tile', zp: 'tile' }, 0); block(5.48, 6.25, .24, 1.17, {}, 3);
  wall('x', .125, 1.29, 3.63, .25, null, 'tile'); wall('x', .125, 3.63, 5.43, .25, null, 'wcWall'); wall('x', .125, 5.43, W, .25, null, 'wall', [d(8.19, 9.21)]);
  block(6.25, 7.97, .24, .45, {}, 3); block(9.79, 13.07, .24, .40, {}, 5);
  wall('z', .115, 1.13, 2.45, .23, null, 'tile'); wall('z', .115, 2.45, D, .23, null, 'acc3'); block(.2, .45, 4.91, 7.87, { xp: 'acc3', zn: 'acc3' }, 2);
  wall('z', 13.21, 0, D, .30, 'wall', null);
  wall('z', 3.63, .25, 2.45, .10, 'tile', 'wcWall'); wall('z', 3.63, 2.45, 7.87, .10, 'wall', 'wall', [d(2.64, 3.57)]);
  wall('z', 5.43, .25, 2.50, .10, 'wcWall', 'wall');
  wall('x', 2.45, .23, 3.58, .10, 'tile', 'wall', [d(2.51, 3.28)]); wall('x', 2.45, 3.68, 5.48, .10, 'wcWall', 'wall', [d(4.39, 5.19)]);
  wall('x', 3.73, 3.68, 6.19, .12); wall('z', 6.14, 3.79, 4.50, .10);
  wall('x', 7.945, 0, 3.63, .17, 'wall', 'facade', [[1.13, 3.28, .9, 2.4]]); wall('x', 7.945, 3.63, W, .17, 'wall', 'facade', [[4.85, 6.57, 0, 2.4], [7.97, 10.10, 0, 2.4], [11.96, 13.02, 0, 2.4]]);
  for (const o of [[4.85, 6.57], [8.98, 10.1], [11.96, 13.02]]) COL[0].push([...o, 7.86, 8.03]); for (const o of [[-1, -.05, 7.9, 15], [13.4, 14.4, 7.9, 15], [-1, 14.4, 13.86, 15]]) COL[0].push(o); COL[0].push([1.13, 3.28, 7.86, 8.03]);
  COL[0].push([8.0, 9.4, -2, .2]); // ana kapı kapalıdır: dışarı çıkılmaz
  block(6.58, 7.97, 7.61, 7.87, {}, 14); block(10.56, 11.85, 7.61, 7.87, {}, 14);
  win(1.13, 3.28, .9, 2.4); win(4.85, 6.57, 0, 2.4); win(7.97, 10.10, 0, 2.4, 2, true); win(11.96, 13.02, 0, 2.4, 1);
  door('x', .125, 8.19, 9.21, .25, 8.19, 1, { entry: true }); door('z', 3.63, 2.64, 3.57, .10, 2.64, -1); door('x', 2.45, 2.51, 3.28, .10, 3.28, -1); door('x', 2.45, 4.39, 5.19, .10, 5.19, -1);
  floor('floorStone', 0, W, 0, D, 0); floor('floorWood', .2, 3.63, 2.45, 7.9); floor('floorBath', .2, 3.63, .2, 2.45); floor('floorBath', 3.63, 5.43, .2, 2.45);

  // ===== MERDİVEN ===== (basamak çizgileri planın 10x büyütmesinden okundu)
  const cx = X => (410 + X / 10) * 3 / 113 - 59 / 113, cz = Z => (28 + Z / 10) * 3 / 113 - 57 / 113;
  const lo = 505, hi = 468, B = [[[88, lo], [88, 910]], [[188, lo], [188, 910]], [[290, lo], [290, 910]], [[392, lo], [392, 910]], [[435, lo], [540, 910]], [[475, lo], [680, 910]], [[525, lo], [845, 910]], [[560, lo], [1010, 830]], [[600, lo], [1010, 630]], [[612, 486], [1010, 486]], [[600, hi], [1010, 335]], [[560, hi], [1010, 140]], [[525, hi], [845, 60]], [[475, hi], [680, 60]], [[435, hi], [540, 60]], [[392, hi], [392, 60]], [[290, hi], [290, 60]]];
  const corner = { 7: [1010, 910], 12: [1010, 60] };
  B[16] = [[285.2, hi], [285.2, 60]]; // son basamak sahanlığa tam dayanır
  const TRE = .045, SOF = .17, orta = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // Kapalı gövde: üstü düz, altı kesintisiz eğimli (alttan bakınca tek parça sıvalı yüzey)
  const prizma = (role, r, top, bot) => {
    const n = r.length, pos = [], c = V3(); r.forEach(([x, z], k) => c.add(V3(x, (top + bot[k]) / 2, z).divideScalar(n)));
    const T = (a, b, d) => { const nn = b.clone().sub(a).cross(d.clone().sub(a)); if (nn.dot(a.clone().add(b).add(d).divideScalar(3).sub(c)) < 0) [b, d] = [d, b]; pos.push(...a.toArray(), ...b.toArray(), ...d.toArray()); };
    const U = r.map(([x, z]) => V3(x, top, z)), L_ = r.map(([x, z], k) => V3(x, bot[k], z));
    for (let k = 0; k < n; k++) { const m = (k + 1) % n; T(U[k], U[m], L_[m]); T(U[k], L_[m], L_[k]); if (k && k < n - 1) { T(U[0], U[k], U[k + 1]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); K.add(role, g);
  };
  for (let i = 1; i <= 16; i++) {
    const p = [B[i - 1][0], B[i - 1][1], ...(corner[i] ? [corner[i]] : []), B[i][1], B[i][0]].map(([x, z]) => [cx(x), cz(z)]), y1 = i * RISE; STEPS.push({ p, y: y1 });
    const h0 = Math.max(0, (i - 1) * RISE - SOF), h1 = Math.max(0, i * RISE - SOF); prizma('stairBody', p, y1 - TRE, corner[i] ? [h0, h0, (h0 + h1) / 2, h1, h1] : [h0, h0, h1, h1]);
    // ön kenar: aşağı yöne bakan dik doğrultu
    const [a, b] = p, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ce = orta(p[p.length - 1], p[p.length - 2]), m = orta(a, b); let nx = -dz / len, nz = dx / len; if (nx * (ce[0] - m[0]) + nz * (ce[1] - m[1]) > 0) { nx = -nx; nz = -nz; }
    const q = p.map(v => [...v]); for (const k of [0, 1]) { q[k][0] += nx * .03; q[k][1] += nz * .03; }
    K.ext('stair', new THREE.Shape(q.map(([x, z]) => new THREE.Vector2(x, -z))), TRE, 0, y1 - TRE, 0, { bev: .006, g: 2 });
    // burun altında gizli LED, rıhta ve alttaki basamağa vuran ışık
    const ry = Math.atan2(nx, nz); K.at(m[0], 0, m[1], ry, () => { K.box('emStair', len * .9, .006, .010, 0, y1 - TRE - .005, .012, { r: 0 }); K.quad('glowH', len * .94, RISE - TRE, 0, y1 - TRE - (RISE - TRE) / 2, .002); K.quad('glowH', len * .8, .2, 0, (i - 1) * RISE + .0035, .102, { rx: -Math.PI / 2 }); });
  }
  { // alt yüz: basamak çizgileri arasında yumuşak geçişli tek sıva yüzeyi
    const alt = i => Math.max(0, i * RISE - SOF), sat = []; for (let i = 0; i <= 16; i++) { sat.push([B[i][0], B[i][1], alt(i)]); if (corner[i + 1]) sat.push([orta(B[i][0], B[i + 1][0]), corner[i + 1], (alt(i) + alt(i + 1)) / 2]); }
    const pos = [], ix = [], NU = 8, NV = 4; let sr = 0; for (let k = 0; k < sat.length; k++) for (let v = 0; v < (k === sat.length - 1 ? 1 : NV); v++, sr++) { const a = sat[k], b = sat[Math.min(k + 1, sat.length - 1)], f = v / NV; for (let u = 0; u <= NU; u++) { const w = u / NU, X = lerp(lerp(a[0][0], a[1][0], w), lerp(b[0][0], b[1][0], w), f), Z = lerp(lerp(a[0][1], a[1][1], w), lerp(b[0][1], b[1][1], w), f); pos.push(cx(X), lerp(a[2], b[2], f), cz(Z)); } }
    for (let r = 0; r < sr - 1; r++) for (let u = 0; u < NU; u++) { const q = r * (NU + 1) + u; ix.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1); }
    const yap = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }; let g = yap(); if (g.attributes.normal.getY(Math.floor(pos.length / 6)) > 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g = yap(); } K.add('stairBody', g.toNonIndexed());
  }
  // ----- Cam korkuluk: alt kenarı basamak burunlarının gerçek hattını izler -----
  const cam = (pts, z, t = .012) => { const q = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: t, bevelEnabled: false }); q.translate(0, 0, z - t / 2); K.add('railGlass', q); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; K.rod('glassEdge', [...a, z], [...b, z], .0035, .0035, 5); } };
  const kupeste = (pts, g) => { // camı tutan bronz profil ve üstünde ceviz küpeşte
    for (let i = 0; i < pts.length - 1; i++) { if (g) K.rod('metal', pts[i], pts[i + 1], .0125); const up = g ? .026 : 0, a = [...pts[i]], b = [...pts[i + 1]]; a[1] += up; b[1] += up; K.rod('wood', a, b, .021, .021, 18); }
    pts.forEach((p, i) => { K.sph('wood', .021, p[0], p[1] + (g ? .026 : 0), p[2], { s: 18, s2: 12 }); if (g && i && i < pts.length - 1) K.sph('metal', .0125, ...p, { s: 14, s2: 10 }); });
  };
  const bag = (x, y, z0, z1) => { const c = (z0 + z1) / 2, L_ = Math.abs(z1 - z0); K.add('metal', new THREE.CylinderGeometry(.011, .011, L_, 16).rotateX(Math.PI / 2), x, y, c); K.add('metal', new THREE.CylinderGeometry(.025, .025, .008, 28).rotateX(Math.PI / 2), x, y, z1); K.add('metal', new THREE.CylinderGeometry(.025, .025, .006, 28).rotateX(Math.PI / 2), x, y, z0); };
  const hat = (P, x) => { let k = 0; while (k < P.length - 2 && x > P[k + 1][0]) k++; const a = P[k], b = P[k + 1]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
  // dış yüz (salon tarafı)
  const DIS = [[10.60, .176], [11.404, .706], [11.796, .882], [12.168, 1.059], [12.606, 1.235], [13.045, 1.30]], zd = 2.676, kes = (P, a, b) => [[a, hat(P, a)], ...P.filter(p => p[0] > a + .02 && p[0] < b - .02), [b, hat(P, b)]];
  for (const [a, b] of [[10.60, 11.596], [11.604, 12.50], [12.508, 13.045]]) { const q = kes(DIS, a, b); cam([...q.map(([x, y]) => [x, Math.max(.015, y - .22)]), ...q.map(([x, y]) => [x, y + .92]).reverse()], zd); for (const x of [a + .12, b - .12]) bag(x, hat(DIS, x) - .10, 2.655, zd + .011); }
  kupeste(DIS.map(([x, y]) => [x, y + .925, zd]), true);
  // iki kolun arasındaki tek parça cam: alt kol burnundan üst kol korkuluğuna kadar
  const IC = [[10.60, .176], [11.135, .529], [11.404, .706], [11.518, .882], [11.624, 1.059], [11.757, 1.235], [11.85, 1.412], [11.965, 1.6]], UST = [[11.135, 3.98], [11.404, 3.75], [11.624, 3.40], [11.85, 3.05], [11.965, 2.86]], zi = 1.5305;
  cam([...IC.map(([x, y]) => [x, Math.max(.015, y - .2)]), ...[...UST].reverse(), [11.135, 1.455], [10.60, 1.10]], zi);
  kupeste([[10.60, 1.105, zi], [11.128, 1.455, zi]], true); kupeste(UST.map(([x, y]) => [x, y + .005, zi]), true);
  const ICR = [[11.128, 1.48, zi], [11.21, 1.54, zi + .052], [11.404, 1.64, zi + .052], [11.624, 1.94, zi + .052], [11.90, 2.36, zi + .052]]; kupeste(ICR, false); for (const k of [2, 3, 4]) bag(ICR[k][0] - .01, ICR[k][1] - .03, zi, zi + .05);
  for (const x of [10.74, 11.28]) bag(x, hat(IC, x) - .10, zi - .011, 1.582);
  // duvar küpeştesi: dönüş ve üst kol boyunca
  const DV = [[13.0, 2.2, 2.56], [13.0, 2.31, 2.44], [13.0, 2.49, 1.91], [13.0, 2.67, 1.53], [13.0, 2.84, 1.13], [13.0, 3.02, .61], [12.95, 3.08, .46], [12.606, 3.2, .46], [12.168, 3.37, .46], [11.796, 3.55, .46], [11.404, 3.72, .46], [11.16, 3.88, .46]]; kupeste(DV, false);
  for (const k of [1, 3, 5]) { const p = DV[k]; K.rod('metal', [p[0], p[1] - .015, p[2]], [13.058, p[1] - .05, p[2]], .007); K.add('metal', new THREE.CylinderGeometry(.022, .022, .006, 24).rotateZ(Math.PI / 2), 13.057, p[1] - .05, p[2]); } for (const k of [7, 8, 9, 10]) { const p = DV[k]; K.rod('metal', [p[0], p[1] - .015, p[2]], [p[0], p[1] - .05, .402], .007); K.add('metal', new THREE.CylinderGeometry(.022, .022, .006, 24).rotateX(Math.PI / 2), p[0], p[1] - .05, .403); }
  // merdiven altı: ceviz kapaklı depo
  const alt = x => hat([[10.862, .006], [11.133, .183], [11.404, .536], [11.796, .712], [12.168, .889], [12.606, 1.065], [13.045, 1.13]], x), panel = (a, b, z, f) => { const n = 6, u = []; for (let k = 0; k <= n; k++) { const x = lerp(a, b, k / n); u.push([x, f(x) + .03]); } const q = new THREE.ExtrudeGeometry(new THREE.Shape([[a, .0], [b, .0], ...u.reverse()].map(p => new THREE.Vector2(...p))), { depth: .02, bevelEnabled: false }); q.translate(0, 0, z); K.add('wood', q, 0, 0, 0, { g: 1 }); };
  for (const [a, b] of [[11.16, 11.63], [11.634, 12.10], [12.104, 12.57], [12.574, 13.04]]) panel(a, b, 2.618, alt); panel(11.16, 11.95, 1.60, x => hat([[10.862, .006], [11.133, .183], [11.404, .536], [11.624, .889], [11.85, 1.24], [11.965, 1.42]], x));
  for (const x of [11.58, 12.05, 12.52, 12.99]) K.box('metal', .008, .16, .012, x, Math.min(alt(x) - .24, .62), 2.644, { r: .002 });

  // ===== ARA DÖŞEME =====
  K = g.slab; const hx = 11.12, slab = (y0, y1, top) => { for (const [a, b, c, e] of [[0, hx, 0, D], [hx, W, 0, .40], [hx, W, 2.67, D], [13.06, W, .40, 2.67]]) face(a, b, y0, y1, c, e, { all: 'wall', zp: e === D ? 'facade' : 'wall', yn: 'ceil', yp: top }); };
  slab(H, F2, null);
  const low = (x0, x1, z0, z1) => face(x0, x1, Y + 2.4, Y + 2.43, z0, z1, { all: 'ceil' });
  Y = 0; low(.2, 3.6, .2, 2.42); low(3.66, 5.4, .2, 2.42);

  // ===== ÜST KAT =====
  K = g.up; Y = F2; L = 1;
  for (const [a, b, c, e] of [[0, hx, 0, D], [hx, W, 0, .40], [hx, W, 2.67, D]]) floor('floorStone', a, b, c, e, 0);
  block(0, 1.16, 0, 1.07, {}, 3); block(5.30, 6.10, .24, 1.19, { xn: 'tile', zp: 'tile', xp: 'tile' }, 0);
  wall('x', .125, 1.16, 3.09, .25, null, 'wall'); wall('x', .125, 3.09, 8.79, .25, null, 'tile'); wall('x', .125, 8.79, W, .25, null, 'wall');
  block(9.77, 13.07, .24, .40, {}, 5);
  wall('z', .16, 1.07, D, .32, null, 'acc5'); wall('z', 13.21, 0, D, .30, 'wall', null);
  wall('z', 3.09, .25, 2.24, .10, 'wall', 'tile', [d(1.24, 2.05)]);
  wall('x', 2.24, 3.04, 6.14, .12, 'tile', 'wall'); wall('x', 2.24, 6.14, 8.79, .12, 'tile', 'wall', [d(6.94, 7.75)]); wall('x', 2.24, 8.79, 9.77, .12);
  wall('z', 6.14, .25, 2.24, .12, 'tile', 'tile'); wall('z', 8.79, .25, 2.24, .12, 'tile', 'wall');
  wall('z', 3.65, 2.20, 3.66, .10, 'wall', 'wall', [d(2.43, 3.36)]); wall('z', 3.65, 3.66, 7.87, .10, 'wall', 'acc7');
  wall('x', 3.66, 3.70, 7.01, .12, 'wall', 'wall', [d(5.67, 6.62)]); wall('x', 3.66, 7.01, 10.02, .12, 'wall', 'wall', [d(7.28, 8.21)]); wall('x', 3.66, 10.02, 11.38, .12, 'wall', 'wall', [d(10.23, 11.16)]);
  wall('z', 7.01, 3.72, 7.87, .10); wall('z', 10.02, 3.72, 7.87, .11, 'acc8', 'acc9');
  wall('z', 11.33, 2.69, 3.66, .10); wall('x', 2.75, 11.28, 13.07, .14);
  const w2 = [[1.44, 3.19], [4.77, 6.60], [7.93, 9.88], [11.96, 13.02]];
  wall('x', 7.945, 0, W, .17, 'wall', 'facade', w2.map(o => [...o, .9, 2.4])); for (const o of w2) { COL[1].push([...o, 7.86, 8.03]); win(...o, .9, 2.4, o[1] - o[0] < 1.3 ? 1 : 2); }
  block(6.60, 7.93, 7.64, 7.87, {}, 14); block(10.08, 11.82, 7.64, 7.87, {}, 14);
  door('z', 3.65, 2.43, 3.36, .10, 2.43, -1); door('z', 3.09, 1.24, 2.05, .10, 2.05, 1); door('x', 3.66, 5.67, 6.62, .12, 6.62, 1); door('x', 3.66, 7.28, 8.21, .12, 7.28, 1); door('x', 3.66, 10.23, 11.16, .12, 10.23, 1); door('x', 2.24, 6.94, 7.75, .12, 7.75, -1);
  floor('floorWood', .2, 3.65, 2.2, 7.9); floor('floorWood', 1.16, 3.09, .2, 1.07); floor('floorWood', .2, 3.09, 1.07, 2.2); floor('floorWood', 3.65, 7.01, 3.66, 7.9); floor('floorWood', 7.01, 10.02, 3.66, 7.9); floor('floorWood', 10.02, 13.1, 3.66, 7.9); floor('floorWood', 11.33, 13.1, 2.75, 3.66);
  floor('floorBath', 3.09, 6.14, .2, 2.24); floor('floorBath', 6.14, 8.79, .2, 2.24);
  // sahanlık korkuluğu
  K.box('railGlass', .012, 1.14, 1.118, 11.135, F2 - .16, 2.107, { r: 0 }); for (const y of [F2 - .16, F2 + .98]) K.rod('glassEdge', [11.135, y, 1.548], [11.135, y, 2.666], .0035, .0035, 5); for (const z of [1.548, 2.666]) K.rod('glassEdge', [11.135, F2 - .16, z], [11.135, F2 + .98, z], .0035, .0035, 5);
  kupeste([[11.135, F2 + .985, zi], [11.135, F2 + .985, 2.672]], true); for (const z of [1.74, 2.48]) for (const y of [F2 - .09]) { K.add('metal', new THREE.CylinderGeometry(.025, .025, .008, 28).rotateZ(Math.PI / 2), 11.145, y, z); K.add('metal', new THREE.CylinderGeometry(.011, .011, .02, 16).rotateZ(Math.PI / 2), 11.125, y, z); }
  K.box('stair', .07, .045, 1.085, 11.118, F2 - .042, .94, { r: .006, g: 2 }); K.box('emStair', .01, .006, .96, 11.14, F2 - .049, .94, { r: 0 }); K.add('glowH', new THREE.PlaneGeometry(1.0, RISE - .05), 11.1215, F2 - .05 - (RISE - .05) / 2, .94, { ry: Math.PI / 2, keep: true }); K.box('metal', .03, .004, 1.13, 11.112, F2 - .001, 2.1, { r: 0 }); COL[1].push([11.06, 11.14, 1.50, 2.67]);
  COL[0].push([10.60, 13.0, 2.645, 2.69], [10.60, 12.15, 1.49, 1.53]); COL[1].push([11.13, 12.1, 1.49, 1.53]);

  K = g.roof; Y = F2; face(0, W, F2 + H, F2 + H + .25, 0, D, { all: 'facade', yn: 'ceil' }); low(3.12, 6.1, .2, 2.2); low(6.18, 8.75, .2, 2.2); low(3.68, 11.3, 2.28, 3.62); low(8.83, 9.8, .2, 2.28);
  // elektrik anahtarları: yalnızca gerçekten duvar olan ve önü açık yerlere
  for (const { K: k, ax, u, c, t, Y: y, L: l } of ANAHTAR) for (const s of [-1, 1]) {
    const X = ax === 'x', dolu = (p, q) => COL[l].some(r => p > r[0] && p < r[1] && q > r[2] && q < r[3]), at = o => X ? [u, c + s * o] : [c + s * o, u]; if (![-.05, .05].every(e => { const [p, q] = X ? [u + e, c] : [c, u + e]; return dolu(p, q); }) || dolu(...at(t / 2 + .1))) continue;
    const [p, q] = at(t / 2 + .004); k.at(p, y + 1.08, q, X ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, () => { k.box('porc', .085, .085, .008, 0, 0, 0, { r: .004 }); k.box('metal', .089, .089, .004, 0, -.002, -.003, { r: .002 }); k.box('trim', .002, .07, .002, 0, .0075, .004, { r: 0 }); });
  }
  return g;
}
