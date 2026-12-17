// ---------- Evin tasarım dili: füme meşe pano, siyah ray ışık, kavisli tavan, krem modüler koltuk, taba deri ----------
// Yerel eksen 4-mobilya.js ile aynı: ön yüz +z, orijin zeminde ortada.
// [a, b] kesitini x boyunca uzatan, normalleri yumuşak şerit
function seritGeo(pts, W, ters = false) {
  const P = [], I = []; for (const [z, y] of pts) P.push(-W / 2, y, z, W / 2, y, z); for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; ters ? I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Orta çizgi boyunca süpürülen yumuşak kabuk: [z, y, yarı kalınlık, genişlik]
function supurGeo(K, n = 30, M = 24) {
  const c = new THREE.CatmullRomCurve3(K.map(k => V3(k[0], k[1], 0)), false, 'centripetal'), P = [], I = [], al = (t, j) => { const u = t * (K.length - 1), i = Math.min(K.length - 2, Math.floor(u)), f = u - i; return lerp(K[i][j], K[i + 1][j], f * f * (3 - 2 * f)); };
  const halka = (t, k, kay) => { const p = c.getPoint(t), d = c.getTangent(t), T = al(t, 2) * k, W = al(t, 3) / 2 - al(t, 2) * (1 - k) * .8; for (let j = 0; j < M; j++) { const a = j / M * 6.28318, C = Math.cos(a), S = Math.sin(a), x = Math.sign(C) * Math.pow(Math.abs(C), .28) * W, m = Math.sign(S) * Math.pow(Math.abs(S), .75) * T; P.push(x, p.y + d.y * kay + d.x * m, p.x + d.x * kay - d.y * m); } };
  const t0 = K[0][2], t1 = K[K.length - 1][2]; halka(0, .5, -t0 * .8); halka(0, .86, -t0 * .5); for (let i = 0; i <= n; i++) halka(i / n, 1, 0); halka(1, .86, t1 * .5); halka(1, .5, t1 * .8);
  const R = n + 5; for (let i = 0; i < R - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; I.push(a, b, a + M, b, b + M, a + M); } for (const [i, s] of [[0, 0], [R - 1, 1]]) { const q = P.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < M; j++) { const k = (i * M + j) * 3; x += P[k] / M; y += P[k + 1] / M; z += P[k + 2] / M; } P.push(x, y, z); for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; s ? I.push(a, b, q) : I.push(b, a, q); } }
  const yap = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }; let g = yap(), h = 0; { const p = g.attributes.position.array, k = g.index.array, a = V3(), b = V3(), e = V3(); for (let i = 0; i < k.length; i += 3) h += a.fromArray(p, k[i] * 3).dot(b.fromArray(p, k[i + 1] * 3).cross(e.fromArray(p, k[i + 2] * 3))); } if (h < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g = yap(); } return g;
}
const yumLathe = (p, n = 26) => new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(n).map(q => [Math.max(0, q.x), q.y]); // abajur kesitini yuvarlatır
Object.assign(F, {
  // --- tavan ve duvar ---
  ray(K, x0, z0, x1, z1, n, y = 2.7) { // tavana gömülü siyah mıknatıslı ray, aralıklı doğrusal spotlar
    const L = Math.hypot(x1 - x0, z1 - z0); K.hang(() => K.at((x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), () => { K.box('black', .036, .02, L, 0, -.007, 0, { r: 0 }); for (let i = 0; i < n; i++) { const z = ((i + .5) / n - .5) * L; K.box('emSpot', .018, .004, .24, 0, -.0095, z, { r: 0 }); for (let k = -3; k < 4; k++) K.box('black', .019, .005, .006, 0, -.0102, z + k * .034, { r: 0 }); } }));
  },
  kavis(K, x0, x1, z = 7.5, y = 2.7) { // tavan pencerenin önünde kıvrılarak iner, arkasından perdeyi ışık yıkar
    const P = [], d = .22, b = .44; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI / 2; P.push([z - b + b * Math.sin(a), y - d * (1 - Math.cos(a))]); } const c = (x0 + x1) / 2, W = x1 - x0;
    K.hang(() => { K.add('ceil', seritGeo(P, W), c, 0, 0); K.box('ceil', W, d, .014, c, y - d, z + .007, { r: 0 }); K.box('emStrip', W - .1, .01, .012, c, y - .07, z + .03, { r: 0 }); });
  },
  pano(K, role, w, h, n, d = .028, y = 0) { // dikey derzli ahşap ya da lake duvar panosu
    const q = w / n; K.box('black', w - .004, h, d - .012, 0, y, (d - .012) / 2, { r: 0 }); for (let i = 0; i < n; i++) K.box(role, q - .005, h, .012, (i - (n - 1) / 2) * q, y, d - .006, { r: .002, g: 1 });
  },
  led(K, w, x, y, z) { const n = K.lam.length, e = K.m.elements; K.box('emStrip', w, .006, .008, x, y, z, { r: 0 }); for (const l of K.lam.slice(n)) { l.c.x += e[8] * .12; l.c.z += e[10] * .12; l.guc = 1.5; } }, // hesap noktası duvardan biraz önde
  heykel(K, x, y, z, ry) { // iç içe geçen fırça metal halkalar ve tek dolu disk
    K.at(x, y, z, ry, () => { const halka = (u, v, d, r) => { const q = new THREE.Shape(); q.absarc(0, 0, r, 0, 2 * PI); const h = new THREE.Path(); h.absarc(0, 0, r - .014, 0, 2 * PI); q.holes.push(h); K.add('metal', new THREE.ExtrudeGeometry(q, { depth: .03, bevelEnabled: false, curveSegments: 64 }), u, v, d, { g: 0 }); }, disk = (r, u, v, d, R) => K.add(r, new THREE.CylinderGeometry(R, R, .012, 72).rotateX(PI / 2), u, v, d); halka(-.14, .05, .012, .36); halka(.2, -.06, .03, .27); halka(.02, .22, .048, .17); disk('metal', .24, .06, .03, .15); disk('travertine', -.26, -.08, .026, .105); });
  },

  // --- oturma ---
  sofa(K, w, role, o = {}) { // alçak modüler koltuk: kalın oturum blokları, silindirik sırt
    const D0 = .98, n = 2, q = w / n, zb = -D0 / 2 + .15; K.box('dark', w - .16, .05, D0 - .2, 0, .012, 0, { r: 0 });
    for (let i = 0; i < n; i++) { const x = (i - .5) * q; K.soft(role, q + .012, .35, D0, x, .055, 0, { r: .045, b: .022 }); F.seam(K, role, q - .004, D0 + .002, .045, x, .3, 0, .0034, { n: 80 }); K.soft(role, q + .012, .35, .27, x, .35, zb, { r: .06, b: .014 }); F.seam(K, role, q - .004, .272, .06, x, .56, zb, .003, { n: 60 }); }
    const kol = o.kol ?? 1; if (kol) { const x = kol * (w / 2 - .13); K.soft(role, .27, .25, D0 - .1, x, .36, .05, { r: .07, b: .01 }); }
    const a = kol ? -kol : -1; F.pillow(K, role, a * (w / 2 - .36), .372, zb + .205, .56, .54, .2, -.3, -a * .12, a * .03); F.pillow(K, 'cushB', -a * (w / 2 - .60), .372, zb + .205, .54, .52, .19, -.32, a * .08, -.03); F.pillow(K, 'cushA', -a * (w / 2 - .90), .378, zb + .315, .46, .34, .15, -.42, a * .05, .04);
    if (o.throw) F.throwOver(K, 'throw', a * (w / 2 - .02), .436, .16, .62, .5, 0, .3);
  },
  yuva(K, role) { // alçak, yuvarlak sırtlı dinlenme koltuğu: kolları saran dolgun kabuk, kalın oturma minderi, kırlent, ceviz kaide
    K.lathe('wood', [[0, 0], [.255, 0], [.27, .012], [.30, .085], [0, .085]], 0, 0, 0, { s: 56 }); K.lathe(role, [[0, .085], [.335, .085], [.365, .105], [.372, .15], [.36, .215], [0, .215]], 0, 0, .015, { s: 64 });
    const h = t => lerp(.60, .335, smooth(.12, .92, t)); K.add(role, tubGeo(.365, .135, 2.0, h, .115)); { const e = []; for (let i = 0; i <= 40; i++) { const th = lerp(-1.9, 1.9, i / 40), H = h(Math.abs(th) / 2.0); e.push([Math.sin(th) * .365, .116 + H, -Math.cos(th) * .365]); } K.tube(role, e, .0028, { n: 90, s: 5 }); }
    K.lathe(role, [[0, .215], [.265, .215], [.297, .232], [.308, .275], [.300, .325], [.27, .352], [.18, .364], [0, .368]], 0, 0, .045, { s: 64 }); { const e = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; e.push([Math.cos(a) * .309, .276, .045 + Math.sin(a) * .309]); } K.tube(role, e, .0026, { closed: true, n: 96, s: 5 }); }
    K.rot(.02, .53, -.175, -.26, .10, .04, () => K.add('cushA', pillowGeo(.40, .33, .13)));
  },
  dil(K, role) { // tek parça heykelsi deri lounge koltuk
    K.add(role, supurGeo([[-.44, .74, .022, .40], [-.41, .60, .032, .52], [-.31, .42, .046, .62], [-.13, .315, .055, .68], [.08, .325, .055, .70], [.26, .37, .05, .70], [.40, .33, .045, .68], [.455, .19, .04, .62], [.44, .035, .032, .56]], 40)); K.add(role, supurGeo([[-.30, .40, .03, .56], [-.32, .24, .05, .56], [-.27, .10, .045, .52], [-.20, .03, .028, .48]], 16));
  },
  coffee(K) { // yüzen taş tabla, petal ayak; yanında kaide sehpa
    K.ext('travertine', shapeBlob(.56, .36, 1.3), .042, 0, .335, 0, { bev: .014 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; K.cyl('travertine', .1, .1, .335, Math.cos(a) * .19, 0, Math.sin(a) * .1, { s: 22 }); }
    K.at(.42, 0, .62, 0, () => { K.lathe('travertine', [[0, 0], [.125, 0], [.135, .008], [.135, .03], [.105, .06], [.085, .12], [.085, .3], [.1, .36], [.15, .395], [.232, .405], [.24, .415], [.24, .432], [.23, .44], [0, .44]], 0, 0, 0, { s: 56 }); F.candle(K, -.06, .44, .02, .04, .075); F.mug(K, .09, .44, -.04); });
    const y = .377; F.books(K, -.2, y, .03, 2, .25); F.bowl(K, 'stoneware', .08, y, -.1, .1, .045); F.vase(K, .24, y, .07, .5);
  },
  chair(K, role = 'sofa2') { // ince ceviz iskelet, dolgun oturma yastığı, sırtı saran tek parça kavisli bant
    for (const sx of [-1, 1]) { K.rod('wood', [sx * .195, .43, .185], [sx * .212, 0, .2], .0155, .0105, 14); K.rod('wood', [sx * .2, .43, -.165], [sx * .212, 0, -.215], .0155, .0105, 14); K.rod('wood', [sx * .2, .42, -.165], [sx * .196, .72, -.196], .0155, .0125, 14); }
    for (const z of [-.165, .185]) K.rod('wood', [-.195, .408, z], [.195, .408, z], .0125, .0125, 10); for (const sx of [-1, 1]) K.rod('wood', [sx * .197, .408, -.165], [sx * .197, .408, .185], .0125, .0125, 10);
    K.soft(role, .47, .085, .455, 0, .414, .01, { r: .075, b: .032 }); F.seam(K, role, .466, .451, .075, 0, .458, .01, .0024, { n: 48, s: 4 });
    const h = t => lerp(.215, .135, smooth(.25, 1, t)), e = []; K.add(role, tubGeo(.235, .05, 1.28, h, .625)); for (let i = 0; i <= 24; i++) { const th = lerp(-1.22, 1.22, i / 24); e.push([Math.sin(th) * .2615, .625 + h(Math.abs(th) / 1.28) / 2, -Math.cos(th) * .2615]); } K.tube(role, e, .002, { n: 48, s: 4 });
  },
  dining(K, w, L) { // masa uzun ekseni z
    K.ext('marble', shapeRR(w, L, .13), .03, 0, .722, 0, { bev: .008 }); K.ext('dark', shapeRR(w - .05, L - .05, .11), .012, 0, .712, 0, { bev: .001 }); for (const z of [-1, 1]) { K.box('dark', w * .62, .712, .045, 0, 0, z * (L / 2 - .40), { r: .006 }); K.box('dark', .045, .712, .3, 0, 0, z * (L / 2 - .56), { r: .006 }); } K.box('dark', .05, .05, L - .9, 0, .655, 0, { r: 0 });
    const y = .752; for (const sx of [-1, 1]) for (const z of [-.62, 0, .62]) K.at(sx * (w / 2 + .1), 0, z, -sx * PI / 2, () => K.rep('chair', k => F.chair(k)));
    F.vase(K, 0, y, -.12, .95); K.box('dark', .2, .012, .42, .02, y, .42, { r: .005 }); F.candlestick(K, .02, y + .012, .32, .13); F.candlestick(K, .03, y + .012, .42, .08); F.bowl(K, 'stoneware', .01, y + .012, .54, .07, .04); F.books(K, -.1, y, -.62, 2, 1.4);
  },
  pendantDining(K, L, y = 2.7) { K.hang(() => { // üç kotta asılı ince dikdörtgen halkalar
    const halka = (w, d, h) => { const s = shapeRR(w, d, .06); s.holes.push(new THREE.Path(shapeRR(w - .05, d - .05, .038).getPoints(8))); return s; };
    for (const [x, z, yy, d] of [[-.1, -.62, 1.86, .62], [.1, .02, 1.66, .72], [-.04, .66, 1.96, .56]]) { K.ext('metal', halka(.24, d), .042, x, yy, z, { bev: .001 }); K.ext('emW', halka(.226, d - .014), .004, x, yy - .004, z, { bev: .0005 }); for (const [a, b] of [[-1, 1], [1, -1]]) K.cyl('black', .0013, .0013, y - yy - .04, x + a * .105, yy + .04, z + b * (d / 2 - .07), { s: 5 }); } K.box('black', .05, .018, L * .86, 0, y - .012, 0, { r: 0 });
  }); },
  tasBahce(K) { // merdivenin altında ışıklı çakıl bahçesi
    const s = shapeBlob(.50, .86, 1.3, 40), P = s.getPoints(60); K.ext('siva', s, .05, 0, 0, 0, { bev: .006 }); K.tube('emStrip', P.filter((_, i) => i % 3 === 0).map(q => [q.x * 1.012, .012, -q.y * 1.012]), .004, { closed: true, n: 110, s: 5 }); const ic = (x, z) => (x / .46) ** 2 + (z / .80) ** 2;
    for (let i = 0, n = 0; i < 900 && n < 210; i++) { const x = (K.r() - .5) * .94, z = (K.r() - .5) * 1.62, e = ic(x, z); if (e > .92) continue; n++; const r = .020 + K.r() * .030, g = new THREE.SphereGeometry(r, 9, 6); g.scale(1, .55 + K.r() * .2, .75 + K.r() * .25); K.add(['stoneware', 'travertine', 'cer', 'siva'][n % 4], g, x, .05 + r * .4, z, { ry: K.r() * 6.28 }); }
    for (const [x, z, r] of [[.14, .42, .15], [-.16, .52, .09], [.2, -.46, .12]]) { const g = new THREE.SphereGeometry(r, 30, 20); g.scale(1.15, .62, .9); K.add('travertine', g, x, .05 + r * .5, z, { ry: r * 20 }); }
    for (const [x, z, h, n] of [[.06, -.08, .78, 13], [-.18, -.38, .52, 9], [.22, .12, .5, 9]]) for (let i = 0; i < n; i++) { const a = i * 2.4; K.add('leafA', leafGeo(h * (.55 + K.r() * .45), .05, .08, .35), x + Math.cos(a) * .05, .05, z + Math.sin(a) * .05, { keep: true, rx: .06 + K.r() * .22, ry: PI / 2 - a }); }
  },
  floorLamp(K) { // bronz kafes içinde opal ışık sütunu
    K.lathe('bronz', [[0, 0], [.135, 0], [.14, .004], [.14, .014], [.135, .018], [0, .018]], 0, 0, 0, { s: 48 }); K.cyl('bronz', .009, .009, .36, 0, .018, 0, { s: 14 });
    const y0 = .37, h = .98, R = .082; K.lathe('emLamba', [[0, 0], [R * .7, .008], [R * .95, .035], [R, .075], [R, h - .075], [R * .95, h - .035], [R * .7, h - .008], [0, h]], 0, y0, 0, { s: 40 });
    for (const y of [y0 - .006, y0 + h * .34, y0 + h + .006]) K.add('bronz', new THREE.TorusGeometry(R + .022, .0045, 8, 56).rotateX(PI / 2), 0, y, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, c = Math.cos(a) * (R + .022), q = Math.sin(a) * (R + .022); K.rod('bronz', [c, y0 - .006, q], [c, y0 + h + .006, q], .0038, .0038, 8); if (i % 2) for (const y of [y0 - .006, y0 + h + .006]) K.rod('bronz', [0, y, 0], [c, y, q], .0035, .0035, 6); }
  },

  // --- televizyon duvarı: füme meşe panolar, ortada taş, yanda ışıklı niş ---
  tvWall(K, w) {
    const mw = 2.5, s = (w - mw) / 2, H_ = 2.7; for (const q of [-1, 1]) K.box('travertine', mw / 2 - .002, H_, .046, q * mw / 4, 0, .023, { r: .002, g: 1 });
    K.at(-(mw + s) / 2, 0, 0, 0, () => { F.pano(K, 'wood', s - .02, H_, 4, .05); for (const y of [.86, 1.02]) K.box('metal', s - .02, .006, .052, 0, y, .0265, { r: 0 }); });
    const nw = .44, pw = s - nw - .02, nx = mw / 2 + .01 + nw / 2; K.at(w / 2 - pw / 2, 0, 0, 0, () => { F.pano(K, 'wood', pw, H_, 2, .05); for (const y of [.86, 1.02]) K.box('metal', pw, .006, .052, 0, y, .0265, { r: 0 }); });
    K.box('travertine', nw, H_, .008, nx, 0, .004, { r: 0, g: 1 }); for (const q of [-1, 1]) K.box('black', .012, H_, .2, nx + q * (nw / 2 - .006), 0, .1, { r: 0 }); for (const [i, y] of [.62, 1.12, 1.62, 2.12].entries()) { K.box('black', nw - .02, .016, .19, nx, y, .097, { r: 0 }); F.led(K, nw - .05, nx, y - .008, .02); const t = y + .016; i === 0 ? F.bowl(K, 'stoneware', nx, t, .11, .09, .08) : i === 1 ? F.bookRow(K, nx, t, .105, .26, .25) : i === 2 ? (F.books(K, nx, t, .11, 2), K.sph('metal', .045, nx, t + .1, .11)) : K.lathe('stoneware', [[0, 0], [.04, 0], [.075, .07], [.05, .16], [.02, .2], [.026, .25], [.018, .25], [0, .2]], nx, t, .11); } F.led(K, nw - .05, nx, 2.66, .02);
    for (const q of [-1]) { K.box('metal', .008, H_, .054, q * (mw / 2 + .005), 0, .027, { r: 0 }); }
    const cw = 3.1, y = .2; K.box('wood', cw, .2, .44, -.1, y, .27, { r: .006 }); K.box('black', cw - .02, .008, .425, -.1, y + .2, .27, { r: 0 }); K.box('wood', cw, .022, .45, -.1, y + .208, .272, { r: .004 }); for (const i of [-1, 0, 1]) K.box('black', .004, .19, .004, -.1 + i * cw / 4, y + .005, .4895, { r: 0 }); F.led(K, cw - .2, -.1, y - .007, .1);
    F.led(K, 1.5, 0, 1.97, .056); K.box('dark', 1.3, .6, .03, 0, 1.12, .062, { r: 0 }); K.box('black', 1.69, .958, .02, 0, 1.0, .087, { r: .004 }); K.quad('screen', 1.676, .944, 0, 1.479, .0985);
    const t = y + .23; K.soft('dark', 1.0, .06, .09, 0, t, .36, { r: .025, wr: 0 }); F.vase(K, -1.38, t, .28, .62, 'pampas'); F.books(K, 1.16, t, .28, 3, .12); F.bowl(K, 'travertine', .78, t, .3, .085, .045);
  },

  // --- yatak odaları ---
  bed(K, w, o = {}) { // baş tarafı -z; baslik: cerceve | dalga | kare | duz
    const L = 2.0, dbl = w > 1.3, hw = w + (dbl ? .16 : .1), hb = o.hb ?? 1.04, zb = -L / 2, rl = o.kumas ?? 'head', tip = o.baslik ?? 'duz';
    K.box('dark', w - .24, .07, L - .3, 0, 0, 0, { r: 0 }); K.soft(rl, w + .12, .24, L + .08, 0, .07, 0, { r: .06, b: 0 }); F.seam(K, rl, w + .122, L + .082, .06, 0, .262, 0, .0036, { n: 120 }); F.seam(K, rl, w + .122, L + .082, .06, 0, .118, 0, .0028, { n: 120 });
    if (tip === 'dalga') { const s = new THREE.Shape(), a = hw / 2; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, hb * .62); s.bezierCurveTo(a, hb * 1.02, a * .62, hb * 1.06, a * .42, hb * .985); s.bezierCurveTo(a * .2, hb * .9, -a * .2, hb * .9, -a * .42, hb * .985); s.bezierCurveTo(-a * .62, hb * 1.06, -a, hb * 1.02, -a, hb * .62); s.lineTo(-a, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .04, bevelThickness: .035, bevelSize: .035, bevelOffset: -.035, bevelSegments: 5, curveSegments: 22 }); K.add(rl, g, 0, .05, zb - .125); }
    else if (tip === 'kare') { const n = Math.round(hw / .27), q = hw / n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) K.soft(rl, q + .003, .283, .12, (i - (n - 1) / 2) * q, .18 + j * .28, zb - .07, { r: .028, b: 0, wr: .002 }); K.box('dark', hw + .01, .9, .02, 0, .1, zb - .135, { r: .003 }); }
    else if (tip === 'cerceve') { K.box('deriK', hw + .12, hb, .07, 0, .06, zb - .1, { r: .02 }); for (const q of [-1, 1]) { K.soft(rl, hw / 2 - .03, hb - .2, .09, q * hw / 4, .16, zb - .045, { r: .035, wr: .002 }); K.rot(q * hw / 4, .16 + (hb - .2) / 2, zb - .012, PI / 2, 0, 0, () => F.seam(K, rl, hw / 2 - .06, hb - .23, .03, 0, 0, 0, .003)); } }
    else { K.soft(rl, hw + .04, hb - .1, .17, 0, .1, zb - .09, { r: .055, wr: .003 }); K.rot(0, .1 + (hb - .1) / 2, zb - .014, PI / 2, 0, 0, () => F.seam(K, rl, hw - .02, hb - .16, .05, 0, 0, 0, .0034, { n: 110 })); for (const x of [-hw / 4, hw / 4]) K.rod(rl, [x, .34, zb - .004], [x, hb - .06, zb - .004], .003, .003, 5); }
    const my = .30, ty = my + .23; K.soft('linen', w - .02, .23, L - .02, 0, my, 0, { r: .06, b: .01 }); F.seam(K, 'linen2', w - .018, L - .018, .06, 0, my + .18, 0, .003, { n: 120 });
    K.at(0, ty + .02, .24, 0, () => K.add(o.duvet ?? 'duvet', drapeGeo(w + .06, L - .46, .25, { puff: .06, amp: .02, fold: 11, wr: .03 }))); K.at(0, ty + .092, -.37, 0, () => K.add('linen', drapeGeo(w + .115, .34, .2, { puff: .014, amp: .004, front: false, wr: .008 }))); K.at(.04, ty + .1, L / 2 - .5, .05, () => K.add(o.ortu ?? 'throw', drapeGeo(w + .16, .56, .33, { puff: .012, amp: .014, fold: 17, front: false, wr: .014 })));
    const py = ty - .028, on = ty + .05, pz = zb + .13, ss = [-1, 1], y1 = o.yastik ?? 'cushA'; if (dbl) { for (const x of ss) { F.pillow(K, y1, x * w * .245, py, pz, w * .45, .5, .17, -.32, 0, x * .015); F.pillow(K, 'linen', x * w * .24, py + .005, pz + .145, w * .42, .43, .15, -.4, 0, -x * .02); } F.pillow(K, 'cushB', w * .06, on - .02, pz + .285, .46, .44, .15, -.46, -.06, .03); F.pillow(K, y1, -w * .12, on, pz + .40, .5, .28, .12, -.6, .05, -.02); }
    else { F.pillow(K, 'linen', 0, py, pz, w * .72, .48, .17, -.34); F.pillow(K, y1, .05, py + .02, pz + .145, .46, .44, .15, -.42, .06, .03); F.pillow(K, 'cushB', -.05, on - .02, pz + .285, .44, .27, .11, -.56, -.05, -.02); }
  },
  komodin(K, tip, o = {}) { // yivli kaide ya da yuvarlatılmış çekmeceli
    if (tip === 'yivli') { F.drum(K, 'travertine', .13, .43, 0, 18); K.lathe('travertine', [[0, 0], [.2, 0], [.225, .01], [.232, .025], [.225, .042], [.21, .048], [0, .048]], 0, .43, 0, { s: 52 }); F.books(K, .03, .478, .02, 2, .3); if (o.vazo) F.vase(K, -.02, .52, 0, .62); return .478; }
    const w = .46, d = .38; for (const y of [.07, .265]) { K.box('cabUp', w, .18, d, 0, y, 0, { r: .045 }); K.box('metal', .1, .012, .012, 0, y + .155, d / 2 + .002, { r: .003 }); } K.box('dark', w - .12, .07, d - .1, 0, 0, 0, { r: 0 }); K.box('black', w - .06, .016, d - .06, 0, .249, 0, { r: 0 }); if (o.vazo) F.vase(K, -.08, .445, 0, .6); else F.books(K, 0, .445, .02, 2, .25); if (o.lamba) F.tableLamp(K, -.08, .445, -.03); return .445;
  },
  sarkit(K, tip, x, z, y, T = 2.7) { K.hang(() => K.at(x, 0, z, 0, () => { // yatak başı okuma sarkıtları
    const tel = (a, b, c = 0) => K.cyl('black', .0015, .0015, T - b, a, b, c, { s: 5 }); K.cyl('black', .045, .045, .02, 0, T - .02, 0, { s: 24 });
    if (tip === 'cam') for (const [a, b, s] of [[-.03, y + .22, 1], [.05, y, -1]]) { tel(a, b + .02, 0); K.rot(a, b, 0, 0, .5, 0, () => { K.add('metal', new THREE.CylinderGeometry(.062, .062, .022, 36).rotateX(PI / 2), 0, 0, 0); K.sph('emSoft', .045, s * .045, -.035, .012, { s: 22, s2: 14 }); }); }
    else if (tip === 'ucgen') for (const [a, b] of [[-.05, y + .18], [.08, y]]) { tel(a, b + .13, 0); const r = .1, P = [0, 1, 2].map(i => { const q = PI / 2 + i * 2 * PI / 3; return [a + Math.cos(q) * r * 1.15, b + Math.sin(q) * r * 1.15, 0]; }); for (let i = 0; i < 3; i++) K.rod('emSoft', P[i], P[(i + 1) % 3], .0075, .0075, 10); P.forEach(p => K.sph('emSoft', .0075, ...p, { s: 10, s2: 8 })); K.sph('metal', .017, a, b + .128, 0, { s: 18, s2: 12 }); }
    else { tel(0, y + .16); K.lathe('metal', [...yumLathe([[.015, .16], [.02, .11], [.06, .085], [.115, .05], [.15, 0]], 18), ...yumLathe([[.146, 0], [.11, .046], [.055, .08], [.0, .09]], 12)], 0, y, 0, { s: 52 }); K.sph('emW', .035, 0, y + .03, 0, { s: 18, s2: 12 }); }
  })); },
  wardrobe(K, w, h, d = .58) { // beyaz mat kapaklı, füme meşe çerçeveli, uzun siyah kulplu
    const n = Math.max(2, Math.round(w / .48)), iw = w - .07, q = iw / n; for (const s of [-1, 1]) K.box('wood', .035, h, d + .012, s * (w / 2 - .0175), 0, (d + .012) / 2, { r: .002, g: 1 }); K.box('wood', w, .035, d + .012, 0, h - .035, (d + .012) / 2, { r: .002 }); K.box('black', iw, h - .05, d - .03, 0, .01, (d - .03) / 2, { r: 0 }); K.box('wood', iw, .06, .02, 0, 0, d - .012, { r: 0 });
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * q; K.box('cabUp', q - .004, 1.93, .02, x, .066, d - .012, { r: .002 }); K.box('cabUp', q - .004, h - .035 - 2.004, .02, x, 2.0, d - .012, { r: .002 }); const s = n % 2 && i === n - 1 ? -1 : i % 2 ? -1 : 1; K.box('black', .016, .95, .026, x + s * (q / 2 - .014), .55, d + .008, { r: .003 }); }
  },
  desk(K, w, o = {}) { // kullanıcı +z tarafında
    const d = .58, y = .75; K.box('wood', w, .03, d, 0, .72, 0, { r: .005 }); K.box('metal', w - .004, .006, d - .004, 0, .714, 0, { r: 0 }); K.box('cab', .4, .56, d - .08, w / 2 - .22, .154, 0, { r: .03 }); for (const q of [.34, .525]) K.box('black', .4, .005, .004, w / 2 - .22, q, d / 2 - .039, { r: 0 }); K.box('dark', .34, .154, d - .16, w / 2 - .22, 0, 0, { r: 0 }); K.box('cab', .05, .714, d - .08, -w / 2 + .045, 0, 0, { r: .012 });
    F.tableLamp(K, w / 2 - .16, y, -.14, 1.05); K.box('leatherTop', .62, .003, .34, -.1, y, .08, { r: .001 }); K.at(-.1, 0, 0, 0, () => F.laptop(K, y)); F.books(K, -w / 2 + .19, y, -.12, 2, .1); K.at(-.12, 0, .5, PI + .14, () => F.chair(K));
  },
  laptop(K, y) { K.box('alu', .32, .012, .22, 0, y + .003, .05, { r: .005 }); K.box('black', .272, .001, .098, 0, y + .0148, .018, { r: 0 }); for (let c = 1; c < 12; c++) K.box('alu', .0022, .0014, .098, (c - 6) * .0228, y + .0148, .018, { r: 0 }); for (let r = 1; r < 5; r++) K.box('alu', .272, .0014, .0022, 0, y + .0148, -.031 + r * .0198, { r: 0 }); K.rot(0, y + .015, -.06, -.28, 0, 0, () => { K.box('alu', .32, .21, .006, 0, 0, 0, { r: .003 }); K.box('black', .312, .2, .001, 0, .005, .0032, { r: 0 }); K.quad('screen2', .298, .184, 0, .106, .0042); }); },
  // --- çalışma odası ---
  kitaplik(K, w, h, d = .34) { // boydan boya koyu raf: arkası yivli, her rafın altında ışık, bir bölmesi lake kapaklı
    const n = 4, q = w / n, R = [.62, 1.06, 1.5, 1.94]; K.box('wood', w, h, .012, 0, 0, .006, { r: 0, g: 1 }); F.flute(K, 'wood', w - .02, h - .02, 0, .01, .012, .03, .009); for (let i = 0; i <= n; i++) if (i !== 2) K.box('black', .02, h, d, -w / 2 + .01 + i * (w - .02) / n, 0, d / 2, { r: 0 }); K.box('black', w, .022, d, 0, h - .022, d / 2, { r: 0 }); K.box('black', w - .02, .06, d - .04, 0, 0, d / 2 - .02, { r: 0 });
    K.box('cab', q - .03, h - .09, d - .01, -w / 2 + q * 1.5, .064, d / 2 + .002, { r: .003, g: 1 }); for (const i of [0, 2, 3]) { const x = -w / 2 + q * (i + .5), al = i === 2 ? 2 : i === 3 ? 0 : 1; K.box('cab', q - .026, .27, .018, x, .065, d - .012, { r: .002 }); K.box('cab', q - .026, .27, .018, x, .34, d - .012, { r: .002 }); K.box('black', q - .02, .55, d - .03, x, .06, (d - .03) / 2, { r: 0 });
      for (const [j, y] of R.entries()) { K.box('black', q + (al === 2 ? .0 : -.02), .018, d - .012, x, y, d / 2 - .004, { r: 0 }); F.led(K, q - .05, x, (R[j + 1] ?? h - .022) - .006, .03); const t = y + .018, m = (i * 3 + j * 2) % 5; if (m === 0) F.bookRow(K, x - q * .12, t, d / 2, q * .62, .28); else if (m === 1) { F.books(K, x, t, d / 2, 3); K.sph('metal', .05, x, t + .13, d / 2); } else if (m === 2) K.add('metal', new THREE.TorusGeometry(.08, .016, 12, 36), x, t + .096, d / 2); else if (m === 3) { F.bookRow(K, x + q * .14, t, d / 2, q * .44, .27); K.lathe('stoneware', [[0, 0], [.05, 0], [.07, .06], [.045, .15], [.03, .17], [.034, .2], [0, .16]], x - q * .28, t, d / 2); } else F.vase(K, x, t, d / 2, .36); } }
  },
  yazihane(K, L = 1.7) { // çift taraflı çalışma masası: koyu tabla, lake ayaklar; kullanıcı +z'de
    const d = .72; K.box('wood', L, .034, d, 0, .716, 0, { r: .012 }); K.box('metal', L - .03, .01, d - .03, 0, .706, 0, { r: 0 }); for (const y of [.04, .375]) K.box('cab', .42, .325, d - .16, L / 2 - .3, y, 0, { r: .05 }); K.box('metal', .36, .7, d - .24, L / 2 - .3, .005, 0, { r: 0 }); K.box('cab', .12, .7, d - .2, -L / 2 + .16, .005, 0, { r: .03 });
    const y = .75; K.box('leatherTop', .6, .003, .36, 0, y, .1, { r: .001 }); F.laptop(K, y + .002); K.at(-L / 2 + .26, y, -.08, 0, () => { K.lathe('metal', [[0, 0], [.04, 0], [.042, .01], [.042, .16], [.03, .2], [.012, .22], [0, .22]], 0, 0, 0, { s: 36 }); K.lathe('metal', [...yumLathe([[.16, .215], [.15, .262], [.112, .308], [.058, .334], [0, .342]], 20).reverse(), ...yumLathe([[.156, .215], [.145, .26], [.105, .302], [0, .332]], 12)], 0, 0, 0, { s: 56 }); K.lathe('emSoft', [[0, .214], [.14, .214], [.148, .22], [0, .23]], 0, 0, 0, { s: 40 }); }); F.books(K, L / 2 - .28, y, -.1, 2, .2); K.box('paper', .21, .008, .297, .5 * L - .62, y, .06, { r: .001 });
    K.at(.02, 0, .68, PI + .25, () => { K.add('arm', tubGeo(.27, .06, 1.75, t => lerp(.5, .2, smooth(.25, 1, t)), .42)); F.cushion(K, 'arm', .5, .1, .48, 0, .41, .03, { r: .045, b: .025 }); K.cyl('black', .022, .022, .3, 0, .1, 0, { s: 16 }); K.cyl('black', .1, .16, .04, 0, .38, 0, { s: 24 }); for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5; K.rod('black', [0, .11, 0], [Math.cos(a) * .3, .045, Math.sin(a) * .3], .016, .011, 8); K.sph('black', .024, Math.cos(a) * .3, .024, Math.sin(a) * .3, { s: 10, s2: 8 }); } });
  },

  // --- banyo ---
  vanity(K, w, o = {}) { // arka duvar z=0: yivli duvar paneli, çekmece, altında ışıklı açık raf, sırtı ışıklı ayna
    const d = .48, sx = o.sx ?? 0, y = .58, t = y + .262, f = 'metal', aw = Math.min(w - .16, (o.mr ?? .36) * 1.9), ah = 1.06, ay = 1.16; K.box('cab', w, 2.4, .014, 0, 0, .007, { r: 0 }); F.flute(K, 'cab', w, 2.4, 0, 0, .014, .022, .0075);
    K.box('wood', w, .24, d - .02, 0, y, d / 2 + .012, { r: .003 }); K.box('black', w - .01, .006, d - .03, 0, y + .24, d / 2 + .012, { r: 0 }); K.box('wood', w, .018, d, 0, y + .245, d / 2 + .014, { r: .003 }); K.box('wood', w - .01, .21, .016, 0, y + .012, d + .006, { r: .002, g: 0 }); K.box('wood', w, .022, d - .06, 0, .24, d / 2 - .01, { r: .003 }); for (const s of [-1, 1]) K.box('wood', .02, .33, d - .08, s * (w / 2 - .01), .255, d / 2 - .016, { r: 0, g: 1 }); F.led(K, w - .08, 0, y - .008, .05); F.led(K, w - .1, 0, .232, .05);
    const n = w > 1.3 ? 3 : 2; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w / n - .02); if (i === n - 1) for (let k = 0; k < 3; k++) K.add('towel2', new THREE.CylinderGeometry(.052, .052, .3, 22).rotateX(PI / 2), x + (k - 1) * .106, .314, d / 2); else for (let k = 0; k < 3; k++) K.soft(k % 2 ? 'towel' : 'towel2', .3, .048, .26, x, .262 + k * .048, d / 2 + .01, { r: .021, wr: .004 }); }
    { const s = shapeRR(.5, .34, .09), s2 = shapeRR(.478, .318, .08); s.holes.push(new THREE.Path(s2.getPoints(10))); K.ext('porc', s, .125, sx, t, d * .54, { bev: .004 }); K.ext('porc', shapeRR(.48, .32, .08), .03, sx, t, d * .54, { bev: .002 }); K.cyl(f, .021, .021, .004, sx, t + .03, d * .54, { s: 24 }); }
    K.cyl(f, .022, .024, .012, sx, t, .085, { s: 24 }); K.cyl(f, .0125, .0125, .27, sx, t, .085, { s: 20 }); K.rod(f, [sx, t + .245, .085], [sx, t + .235, .225], .009); K.cyl(f, .008, .008, .012, sx, t + .222, .218, { s: 12 }); K.cyl(f, .015, .0125, .03, sx, t + .27, .085, { s: 20 });
    K.box('emStrip', aw + .016, ah + .016, .014, sx, ay - .008, .026, { r: .004 }); K.box('black', aw + .002, ah + .002, .006, sx, ay - .001, .036, { r: 0 }); K.quad('mirror', aw, ah, sx, ay + ah / 2, .0402);
    const e = o.e ?? (sx > 0 ? -1 : 1), ex = e * (w / 2 - .13); K.cyl('black', .028, .03, .12, ex - .05, t, .14, { s: 20 }); K.cyl(f, .005, .005, .035, ex - .05, t + .12, .14, { s: 8 }); K.box(f, .036, .007, .009, ex - .04, t + .151, .14, { r: .002 }); F.candle(K, ex + .05, t, .16, .032, .07);
  },
});
