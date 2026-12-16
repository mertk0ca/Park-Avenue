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
  const tiled = r => r === 'tile' || r === 'wall';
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
    X ? K.box('metal', w, .009, .044, (a + b) / 2, Y, c, { r: .003 }) : K.box('metal', .044, .009, w, c, Y, (a + b) / 2, { r: .003 }); /* eşik: kapı kanadının kalınlığında */
    const j = (u, ww, y, hh) => X ? K.box('door', ww, hh, t, u, Y + y, c, { r: 0, g: 1 }) : K.box('door', t, hh, ww, c, Y + y, u, { r: 0, g: 1 }); j(a + .008, .016, 0, DH); j(b - .008, .016, 0, DH); j((a + b) / 2, w, DH - .016, .016);
    // kanat (yerel: menteşe orijinde, +x yönünde uzanır)
    const k = new Kit(), lw = w - .04; k.box(opt.entry ? 'wood' : 'door', lw, DH - .036, .04, lw / 2, .014, 0, { r: .003, g: 1 });
    if (!opt.entry) for (const s of [-1, 1]) for (const [m, e, h] of [[.115, .02, .007], [.15, .007, .004]]) { const x0 = m, x1 = lw - m, y0 = m + .03, y1 = DH - .03 - m, z = s * (.02 + h / 2 - .001); for (const x of [x0, x1]) k.box('door', e, y1 - y0 + e, h, x, y0 - e / 2, z, { r: .0028 }); for (const y of [y0, y1]) k.box('door', x1 - x0, e, h, lw / 2, y - e / 2, z, { r: .0028 }); } // profilli lake kapı
    for (const y of [.25, 1.05, 1.85]) k.cyl('metal', .008, .008, .09, -.004, y, dir > 0 ? .024 : -.024, { s: 12 }); if (!opt.entry) k.box('dark', lw - .1, .004, .012, lw / 2, .011, 0, { r: 0 }); const uc = hinge === a ? b + .16 : a - .16; ANAHTAR.push({ K, ax, u: uc, c, t, Y, L });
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
  wall('x', .125, 1.29, 3.63, .25, null, 'tile'); wall('x', .125, 3.63, 5.43, .25, null, 'wall'); wall('x', .125, 5.43, W, .25, null, 'wall', [d(8.19, 9.21)]);
  block(6.25, 7.97, .24, .45, {}, 3); block(9.79, 13.07, .24, .40, {}, 5);
  wall('z', .115, 1.13, 2.45, .23, null, 'tile'); wall('z', .115, 2.45, D, .23, null, 'wall'); block(.2, .45, 4.91, 7.87, { xp: 'wall', zn: 'wall' }, 2);
  wall('z', 13.21, 0, D, .30, 'wall', null);
  wall('z', 3.63, .25, 2.45, .10, 'tile', 'wall'); wall('z', 3.63, 2.45, 7.87, .10, 'wall', 'wall', [d(2.64, 3.57)]);
  wall('z', 5.43, .25, 2.50, .10, 'wall', 'wall');
  wall('x', 2.45, .23, 3.58, .10, 'tile', 'wall', [d(2.51, 3.28)]); wall('x', 2.45, 3.68, 5.48, .10, 'wall', 'wall', [d(4.39, 5.19)]);
  wall('x', 3.73, 3.68, 6.19, .12); wall('z', 6.14, 3.79, 4.50, .10);
  wall('x', 7.945, 0, 3.63, .17, 'wall', 'facade', [[1.13, 3.28, .9, 2.4]]); wall('x', 7.945, 3.63, W, .17, 'wall', 'facade', [[4.85, 6.57, 0, 2.4], [7.97, 10.10, 0, 2.4], [11.96, 13.02, 0, 2.4]]);
  for (const o of [[4.85, 6.57], [8.98, 10.1], [11.96, 13.02]]) COL[0].push([...o, 7.86, 8.03]); for (const o of [[-1, -.05, 7.9, 15], [13.4, 14.4, 7.9, 15], [-1, 14.4, 13.86, 15]]) COL[0].push(o); COL[0].push([1.13, 3.28, 7.86, 8.03]);
  COL[0].push([8.0, 9.4, -2, .2]); // ana kapı kapalıdır: dışarı çıkılmaz
  block(6.58, 7.97, 7.61, 7.87, {}, 14); block(10.56, 11.85, 7.61, 7.87, {}, 14);
  win(1.13, 3.28, .9, 2.4); win(4.85, 6.57, 0, 2.4); win(7.97, 10.10, 0, 2.4, 2, true); win(11.96, 13.02, 0, 2.4, 1);
  door('x', .125, 8.19, 9.21, .25, 8.19, 1, { entry: true }); door('z', 3.63, 2.64, 3.57, .10, 2.64, -1); door('x', 2.45, 2.51, 3.28, .10, 3.28, -1); door('x', 2.45, 4.39, 5.19, .10, 5.19, -1);
  floor('floorWood', 0, W, 0, D, 0); floor('floorStone', 3.63, 6.2, 3.73, 7.9); K.box('metal', .008, .004, 3.37, 6.2, .0005, 6.18, { r: 0 }); /* mutfak taşı ile parke arasında ince çıta */ floor('floorBath', .2, 3.63, .2, 2.45); floor('floorBath', 3.63, 5.43, .2, 2.45);

  // ===== MERDİVEN ===== Kavisli, tek omurgalı: yerden kopuk kalın ahşap basamaklar, her burnun altında ışık, ortada tavana uzanan ince çubuk perde
  {
    const MX = 11.912, MZ = 1.527, R1 = 1.122, R0 = .15, TH = .075, N = 16, gi = (MX - 10.6) / 5, gc = (MX - 11.126) / 3;
    // s: basamak sayısıyla ölçülen yol, r: göbekten uzaklık. İlk 5 düz, 8 dönüş, 3 düz
    const yer = (s, r) => { if (s <= 5) return [10.6 + s * gi, MZ + r]; if (s >= 13) return [MX - (s - 13) * gc, MZ - r]; const t = Math.PI / 2 - (s - 5) * Math.PI / 8; return [MX + r * Math.cos(t), MZ + r * Math.sin(t)]; };
    const yon = s => s <= 5 ? [1, 0] : s >= 13 ? [-1, 0] : (t => [Math.sin(t), -Math.cos(t)])(Math.PI / 2 - (s - 5) * Math.PI / 8); // çıkış yönü
    const plan = (s0, s1, a, b, n) => { const P = []; for (let k = 0; k <= n; k++) P.push(yer(lerp(s0, s1, k / n), b)); for (let k = n; k >= 0; k--) P.push(yer(lerp(s0, s1, k / n), a)); return P; };
    const sekil = P => new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (let i = 1; i <= N; i++) {
      const y = i * RISE, n = i > 5 && i < 14 ? 6 : 1, o = .022 / (n > 1 ? .24 : gi), s0 = Math.max(0, i - 1 - o); STEPS.push({ p: plan(i - 1, i, R0 - .02, R1 - (n > 1 ? .16 : 0), n), y });
      K.ext('stair', sekil(plan(s0, i, R0, R1, n)), TH, 0, y - TH, 0, { bev: .004, g: 2 });
      // burnun altına gömülü ışık ve alttaki yüzeye düşen yıkaması
      const A0 = yer(s0, R0 + .04), A1 = yer(s0, R1 - .03), d = yon(s0), c = k => [(A0[0] + A1[0]) / 2 + d[0] * k, (A0[1] + A1[1]) / 2 + d[1] * k], L_ = R1 - R0 - .07, ry = Math.atan2(-d[0], -d[1]);
      { const [x, z] = c(.001); K.at(x, 0, z, ry, () => K.box('emStair', L_, .011, .006, 0, y - TH + .004, .0, { r: 0 })); } { const [x, z] = c(.028); K.at(x, 0, z, ry, () => K.box('emStair', L_, .004, .022, 0, y - TH - .004, 0, { r: 0 })); }
      { const P = [], U = [], n2 = 6, h = (i - 1) * RISE + (i === 1 ? .006 : .0035), q = (f, r) => { const s = s0 + .02 - f * .97; return s < 0 ? [10.6 + s * gi, MZ + r] : yer(s, r); }; for (let k = 0; k < n2; k++) { const f0 = k / n2, f1 = (k + 1) / n2, A = [f0, R0 + .015], B_ = [f0, R1 - .005], C = [f1, R1 - .005], D_ = [f1, R0 + .015]; for (const [f, r] of [A, B_, C, A, C, D_]) { const [x, z] = q(f, r); P.push(x, h, z); U.push(.5, 1 - f); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, j) => j % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); K.add('isima', g, 0, 0, 0, { keep: true }); }
    }
    // omurga: basamakların altından akan tek kiriş; üst kenarı her basamağın arkasına değer, basamağın önündeki boşluğu ince kama doldurur
    const kiris = (s0, s1, r0, r1, ust, alt, n) => { const P = [], ix = []; for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), a = yer(s, r0), b = yer(s, r1), u = ust(s), v = alt(s); P.push([a[0], u, a[1]], [b[0], u, b[1]], [b[0], v, b[1]], [a[0], v, a[1]]); }
      const pos = [], q = (a, b, c, d) => { for (const i of [a, b, c, a, c, d]) pos.push(...P[i]); }; for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; q(k * 4 + j, k * 4 + m, k * 4 + 4 + m, k * 4 + 4 + j); } q(3, 2, 1, 0); const z = n * 4; q(z, z + 1, z + 2, z + 3);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const w = g.attributes.normal; if (w.getY(0) < 0) { for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); } K.add('omurga', g); };
    kiris(.75, 16, .50, .74, s => s * RISE - TH, s => Math.max(.0, s * RISE - TH - .20 * smooth(.7, 2, s)), 80); for (let i = 2; i <= N; i++) kiris(i - .82, i, .55, .69, () => i * RISE - TH, s => s * RISE - TH - .01, 4);
    // dış kenar: basamak uçlarını izleyen kavisli cam ve ince tutamak
    const M_ = 96, yum = []; for (let k = 0; k <= M_; k++) { const s = k / M_ * 16; let t = 0, w = 0; for (let j = -8; j <= 8; j++) { const q = clamp(s + j * .16, 0, 16), e = Math.exp(-j * j / 22); t += q * e; w += e; } yum.push([s, t / w * RISE]); }
    const cs = yum.filter(([s]) => s <= 12.4), rc = R1 + .012, serit = r => { const P = [], ix = []; cs.forEach(([s, y]) => { const [x, z] = yer(s, r); P.push(x, Math.max(.01, y - .17), z, x, y + .93, z); }); for (let k = 0; k < cs.length - 1; k++) ix.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    K.add('railGlass', serit(rc)); { const u = cs.map(([s, y]) => { const [x, z] = yer(s, rc); return [x, y + .93, z]; }), v = cs.map(([s, y]) => { const [x, z] = yer(s, rc); return [x, Math.max(.01, y - .17), z]; }); K.tube('glassEdge', v, .004, { n: 90, s: 5 }); K.rod('glassEdge', v[0], u[0], .004, .004, 5); K.rod('glassEdge', v.at(-1), u.at(-1), .004, .004, 5); }
    { const T = yum.filter((_, k) => k % 4 === 0).map(([s, y]) => { const [x, z] = yer(s, s > 12 ? lerp(rc, R1 - .06, smooth(12, 13.2, s)) : rc); return [x, y + .945, z]; }); K.tube('bronz', T, .015, { n: 150, s: 12 }); for (const q of [T[0], T.at(-1)]) K.sph('bronz', .015, ...q, { s: 14, s2: 10 }); for (const q of [T.at(-2), T.at(-5)]) K.rod('bronz', q, [q[0], q[1] - .02, .4], .006); }
    for (let i = 1; i <= 12; i += 1) { const d = yon(i - .5), a = yer(i - .5, R1 - .01), b = yer(i - .5, rc + .012), h = i * RISE - TH / 2; K.rod('bronz', [a[0], h, a[1]], [b[0], h, b[1]], .011, .011, 14); } // camı basamağa bağlayan küçük pimler
    // göbek: iki kolu ayıran, yerden üst kat tavanına uzanan ince bronz çubuklar
    for (let x = 10.70; x < 12.0; x += .062) K.cyl('bronz', .0065, .0065, (x < 11.16 ? H : F2 + H) - .004, x, .002, MZ, { s: 8 }); K.box('bronz', 1.34, .012, .05, 11.34, 0, MZ, { r: .002 });
  }
  // ===== ARA DÖŞEME =====
  K = g.slab; const hx = 11.12, slab = (y0, y1, top) => { for (const [a, b, c, e] of [[0, hx, 0, D], [hx, W, 0, .40], [hx, W, 2.67, D], [13.06, W, .40, 2.67]]) face(a, b, y0, y1, c, e, { all: 'wall', zp: e === D ? 'facade' : 'wall', yn: 'ceil', yp: top }); };
  slab(H, F2, null);
  const low = (x0, x1, z0, z1) => face(x0, x1, Y + 2.4, Y + 2.43, z0, z1, { all: 'ceil' });
  Y = 0; low(.2, 3.6, .2, 2.42); low(3.66, 5.4, .2, 2.42);

  // ===== ÜST KAT =====
  K = g.up; Y = F2; L = 1;
  for (const [a, b, c, e] of [[0, hx, 0, D], [hx, W, 0, .40], [hx, W, 2.67, D]]) floor('floorWood', a, b, c, e, 0);
  block(0, 1.16, 0, 1.07, {}, 3); block(5.30, 6.10, .24, 1.19, { xn: 'tile', zp: 'tile', xp: 'tile' }, 0);
  wall('x', .125, 1.16, 3.09, .25, null, 'wall'); wall('x', .125, 3.09, 8.79, .25, null, 'tile'); wall('x', .125, 8.79, W, .25, null, 'wall');
  block(9.77, 13.07, .24, .40, {}, 5);
  wall('z', .16, 1.07, D, .32, null, 'wall'); wall('z', 13.21, 0, D, .30, 'wall', null);
  wall('z', 3.09, .25, 2.24, .10, 'wall', 'tile', [d(1.24, 2.05)]);
  wall('x', 2.24, 3.04, 6.14, .12, 'tile', 'wall'); wall('x', 2.24, 6.14, 8.79, .12, 'tile', 'wall', [d(6.94, 7.75)]); wall('x', 2.24, 8.79, 9.77, .12);
  wall('z', 6.14, .25, 2.24, .12, 'tile', 'tile'); wall('z', 8.79, .25, 2.24, .12, 'tile', 'wall');
  wall('z', 3.65, 2.20, 3.66, .10, 'wall', 'wall', [d(2.43, 3.36)]); wall('z', 3.65, 3.66, 7.87, .10, 'wall', 'wall');
  wall('x', 3.66, 3.70, 7.01, .12, 'wall', 'wall', [d(5.67, 6.62)]); wall('x', 3.66, 7.01, 10.02, .12, 'wall', 'wall', [d(7.28, 8.21)]); wall('x', 3.66, 10.02, 11.38, .12, 'wall', 'wall', [d(10.23, 11.16)]);
  wall('z', 7.01, 3.72, 7.87, .10); wall('z', 10.02, 3.72, 7.87, .11, 'wall', 'wall');
  wall('z', 11.33, 2.69, 3.66, .10); wall('x', 2.75, 11.28, 13.07, .14);
  const w2 = [[1.44, 3.19], [4.77, 6.60], [7.93, 9.88], [11.96, 13.02]];
  wall('x', 7.945, 0, W, .17, 'wall', 'facade', w2.map(o => [...o, .9, 2.4])); for (const o of w2) { COL[1].push([...o, 7.86, 8.03]); win(...o, .9, 2.4, o[1] - o[0] < 1.3 ? 1 : 2); }
  block(6.60, 7.93, 7.64, 7.87, {}, 14); block(10.08, 11.82, 7.64, 7.87, {}, 14);
  door('z', 3.65, 2.43, 3.36, .10, 2.43, -1); door('z', 3.09, 1.24, 2.05, .10, 2.05, 1); door('x', 3.66, 5.67, 6.62, .12, 6.62, 1); door('x', 3.66, 7.28, 8.21, .12, 7.28, 1); door('x', 3.66, 10.23, 11.16, .12, 10.23, 1); door('x', 2.24, 6.94, 7.75, .12, 7.75, -1);
  floor('floorBath', 3.09, 6.14, .2, 2.24); floor('floorBath', 6.14, 8.79, .2, 2.24);
  // sahanlık korkuluğu: döşemeye gömülü çerçevesiz cam
  K.box('railGlass', .012, 1.08, 1.246, 11.10, F2 - .16, 2.043, { r: 0 }); K.rod('bronz', [11.10, F2 + .93, 1.42], [11.10, F2 + .93, 2.67], .015, .015, 12); K.sph('bronz', .015, 11.10, F2 + .93, 1.42, { s: 14, s2: 10 }); K.rod('glassEdge', [11.10, F2, 1.42], [11.10, F2 + .92, 1.42], .0045, .0045, 6);
  K.box('stair', .07, .03, 1.085, 11.118, F2 - .0275, .94, { r: .003, g: 2 }); K.box('stairBody', .006, .16, 1.118, 11.123, F2 - .16, 2.107, { r: 0 }); COL[1].push([11.06, 11.14, 1.50, 2.67]);
  COL[0].push([10.60, 11.95, 2.645, 2.69], [10.60, 12.0, 1.51, 1.54]); COL[1].push([11.13, 12.0, 1.51, 1.54]);

  K = g.roof; Y = F2; face(0, W, F2 + H, F2 + H + .25, 0, D, { all: 'facade', yn: 'ceil' }); low(3.12, 6.1, .2, 2.2); low(6.18, 8.75, .2, 2.2); low(3.68, 11.3, 2.28, 3.62); low(8.83, 9.8, .2, 2.28);
  // elektrik anahtarları: yalnızca gerçekten duvar olan ve önü açık yerlere
  for (const { K: k, ax, u, c, t, Y: y, L: l } of ANAHTAR) for (const s of [-1, 1]) {
    const X = ax === 'x', dolu = (p, q) => COL[l].some(r => p > r[0] && p < r[1] && q > r[2] && q < r[3]), at = o => X ? [u, c + s * o] : [c + s * o, u]; if (![-.05, .05].every(e => { const [p, q] = X ? [u + e, c] : [c, u + e]; return dolu(p, q); }) || dolu(...at(t / 2 + .1))) continue;
    const [p, q] = at(t / 2 + .004); k.at(p, y + 1.08, q, X ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2, () => { k.box('porc', .085, .085, .008, 0, 0, 0, { r: .004 }); k.box('metal', .089, .089, .004, 0, -.002, -.003, { r: .002 }); k.box('trim', .002, .07, .002, 0, .0075, .004, { r: 0 }); });
  }
  return g;
}
