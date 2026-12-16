// ---------- Bloklar: kat kat geri çekilen kütle, dalgalı beyaz balkon bantları, pencereler ----------
// Yerel eksen: X cephe boyunca, +Z ön cephe. mir: basamaklar sağ uçta ise X aynalanır.
const KATY = f => f <= 2 ? f * 3 : 6 + (f - 2) * 3.1, KATS = 17;
// Ölçüler kuşbakışı görselden ve cephe görsellerinden alındı. on / ar: [bu kattan aşağısı, duvarın basamaklı uçtaki yeri]; ön ve arka sıra ayrı ayrı geri çekilir.
// zon: b balkonlu bölüm, d düz sıvalı bölüm, u uç bölüm (düşey çizgili kaplama, her katta bant), k koyu merdiven kulesi. surek: beyaz bandın bütün cepheyi dolaştığı katlar
const EBLOK = { // güney ucu basamaklı, dairenin bulunduğu blok (yerel eksen = dünya)
  R: 56.3, zf: 8.03, zb: -9, zm: 0, mir: 1, m: new THREE.Matrix4(), skip: [0, 13.36], surek: f => f % 2 === 1,
  on: [[2, -16.6], [9, -7.6], [13, 3.6], [17, 9.1]], ar: [[2, -16.6], [5, -12.6], [9, -7.8], [13, -.8], [17, 6.4]],
  zon: [[-99, -4.2, 'u'], [-4.2, .8, 'b'], [.8, 3.2, 'd'], [3.2, 13.3, 'b'], [13.3, 22.6, 'k'], [22.6, 33, 'b'], [33, 43.2, 'd'], [43.2, 99, 'b']], cati: [[29, 43.5, -2.2, 7.2, 3.2]],
};
const BBLOK = (() => { const z1 = 135.6, m = new THREE.Matrix4().set(0, 0, -1, SX(312) + 1.6 + 8.2, 0, 1, 0, 0, -1, 0, 0, z1, 0, 0, 0, 1), L = [[2, 1.7], [3, 8], [5, 12.2], [7, 17.4], [9, 25.6], [11, 38.8], [13, 48.3], [15, 64.1], [17, 70.5]]; // yerel X=0 doğu ucu
  return { R: 124, zf: 8.2, zb: -8.2, zm: 0, mir: 1, m, surek: f => f > 4 && f % 2 === 1, on: L, ar: L.map(([f, x], i) => [f, x - [0, -1, -1, -1, 0, 0, 0, 0, 0][i]]),
    zon: [[-99, 21.9, 'u'], [21.9, 29.9, 'b'], [29.9, 31.8, 'd'], [31.8, 36.8, 'b'], [36.8, 44.9, 'd'], [44.9, 52.9, 'b'], [52.9, 57.9, 'd'], [57.9, 73.8, 'b'], [73.8, 76.9, 'd'], [76.9, 85.4, 'b'], [85.4, 88.5, 'd'], [88.5, 104.9, 'b'], [104.9, 107.6, 'd'], [107.6, 114.6, 'b'], [114.6, 117, 'd'], [117, 199, 'b']], cati: [[108, 122.5, 1, 7.2, 3.2]], yazi: 1 }; })();
class Orgu { // dörtgen toplayıcı: konum, normal, köşe rengi
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  dort(a, b, c, d, n, r) { // sıra normal yönüne göre düzeltilir
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], t = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2], q = t < 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d], K = Array.isArray(r[0]) ? (t < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) : null;
    q.forEach((v, i) => { const s = K ? r[K[i]] : r; this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(s[0], s[1], s[2]); });
  }
  ser(a, b, c, d, na, nb, r) { // a-b alt, c-d üst; normal a/d ucunda na, b/c ucunda nb
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], t = (e[1] * f[2] - e[2] * f[1]) * na[0] + (e[2] * f[0] - e[0] * f[2]) * na[1] + (e[0] * f[1] - e[1] * f[0]) * na[2], q = t < 0 ? [[a, na], [c, nb], [b, nb], [a, na], [d, na], [c, nb]] : [[a, na], [b, nb], [c, nb], [a, na], [c, nb], [d, na]];
    for (const [v, n] of q) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(r[0], r[1], r[2]); }
  }
  kutu(x0, x1, y0, y1, z0, z1, r, alt = false) { const P = (x, y, z) => [x, y, z]; this.dort(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), [0, 0, 1], r); this.dort(P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), [0, 0, -1], r); this.dort(P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), [1, 0, 0], r); this.dort(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), [-1, 0, 0], r); this.dort(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), [0, 1, 0], r); if (alt) this.dort(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), [0, -1, 0], r); }
  geo(m) { const g = new THREE.BufferGeometry(), n = this.p.length / 3, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = i * 3, y = Math.abs(this.n[q + 1]) > .6; uv[i * 2] = y ? this.p[q] : Math.abs(this.n[q]) > .7 ? this.p[q + 2] : this.p[q]; uv[i * 2 + 1] = y ? this.p[q + 2] : this.p[q + 1]; } g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (m) { g.applyMatrix4(m); if (m.determinant() < 0) for (const a of Object.values(g.attributes)) { const q = a.array, s = a.itemSize; for (let i = 0; i < n; i += 3) for (let k = 0; k < s; k++) { const t = q[(i + 1) * s + k]; q[(i + 1) * s + k] = q[(i + 2) * s + k]; q[(i + 2) * s + k] = t; } } } return g; }
}
const kar = (c, a, u) => { const x = c.map(v => v * a), y = c.map(v => v * u); return [x, x, y, y]; }; // dip ve tavan gölgesi: [alt, alt, üst, üst]
const CEPHE = { pil: renk('#a89c8d'), tas: renk('#a6917b'), tasK: renk('#7d6d5d'), koyu: renk('#3f3f41'), kule: renk('#4a4848'), gri: renk('#7b6c5f'), ic: renk('#7e6e60'), bant: renk('#efe9df'), sof: renk('#a08167'), sof2: renk('#a08468'), zem: renk('#86705f'), cati: renk('#80695b') };

function blokKur(o, T_) { const r3 = rng(o.yazi ? 17 : 13); // T_: ortak toplayıcılar { duvar, bant, sofit, cam, zemin, pen[], cit[], mobilya[], koni[] }
  const { R, zf, zb, zm, m } = o, rr = rng(o.yazi ? 7 : 3), sin = (L, f) => L.find(q => f < q[0])?.[1] ?? null, bol = x => o.zon.find(z => x >= z[0] && x < z[1])[2], tmp = V3(), kon = (x, y, z, n, w = 1, h = 1, e = 1) => { const d = V3(...n).transformDirection(m); return new THREE.Matrix4().compose(V3(x, y, z).applyMatrix4(m), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(d.x, d.z), 0)), V3(w, h, e)); }, pen = (x, y, z, w, h, n, tur) => { T_.pen.push([kon(x, y, z, n, w, h), tur, rr(), rr()]); dograma(kon, T_.cubuk, x, y, z, w, h, n, tur ? 0 : 1); }; // ayna dönüşümünde de ön yüz dışarı bakar
  const cok = f => { const a = sin(o.on, f), b = sin(o.ar, f); return [[a, zf], [R, zf], [R, zb], [b, zb], ...(Math.abs(a - b) > .05 ? [[b, zm], [a, zm]] : [])]; };
  // Katta gerçekten var olan bölümler: basamağın yarıda kestiği balkon bölümü balkonsuz kalır
  const bolK = (f, x, arka) => { const a = sin(arka ? o.ar : o.on, Math.min(f, KATS - 1)), z = o.zon.find(q => x >= q[0] && x < q[1]); return z[2] === 'b' && z[0] < a - .4 && z[0] > -50 ? f < 9 ? 'u' : 'd' : z[2]; };
  const ADIM = { d: [2.5, 1.4], b: [3, 2.2], u: [3, 1.7], k: [2.35, 1.15] };
  // duvarlar ve pencereler
  for (let f = 0; f < KATS; f++) {
    const P = cok(f), y0 = KATY(f), y1 = KATY(f + 1), pod = f < 2;
    for (let e = 0; e < P.length; e++) {
      const A0 = P[e], B0 = P[(e + 1) % P.length], L = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), dx = (B0[0] - A0[0]) / L, dz = (B0[1] - A0[1]) / L, n = [-dz, 0, dx], on = Math.abs(dx) > .5, arka = on && dx < 0, X = s => A0[0] + dx * s, Z = s => A0[1] + dz * s;
      const bl = [[0, 'u'], [L, '']]; if (on) { bl.length = 0; for (const z of o.zon) { const p = (z[0] - A0[0]) * dx, q = (z[1] - A0[0]) * dx, a = clamp(Math.min(p, q), 0, L), b = clamp(Math.max(p, q), 0, L); if (b - a > .05) bl.push([a, pod ? z[2] : bolK(f, (X(a) + X(b)) / 2, arka)]); } bl.sort((a, b) => a[0] - b[0]); bl.push([L, '']); }
      const BR = []; for (let j = 0; j + 1 < bl.length; j++) { const a = bl[j][0], b = bl[j + 1][0], t = bl[j][1], N = Math.max(1, Math.round((b - a) / ADIM[t][0])); for (let i = 0; i < N; i++) BR.push([a + (b - a) * i / N, (b - a) / N, t, i, N]); }
      for (const [s0, p, zn, i, N] of BR) {
        const sc = s0 + p / 2, xc = X(sc); if (o.skip && pod && e === 0 && xc > o.skip[0] && xc < o.skip[1]) continue;
        const bal = !pod && zn === 'b' && on, kule = zn === 'k' && e === 0, duz = pod && !kule || zn === 'd' || !on && f > 8, T = duz ? T_.duvar : T_.lam, ww = Math.min(p - .5, pod && zn !== 'k' && zn !== 'd' ? 1.75 : ADIM[zn][1]), a = (p - ww) / 2, g = .26, r1 = kule ? CEPHE.kule : pod ? CEPHE.tas : zn === 'd' || duz ? CEPHE.pil : bal ? CEPHE.ic : CEPHE.gri, r2 = CEPHE.koyu, G1 = bal ? kar(r1, .9, .6) : kar(r1, .97, (f < 2 ? f === 1 : o.surek(f + 1) || zn === 'u') ? .74 : .93);
        const Q = (s, d, y) => [X(s) + n[0] * d, y, Z(s) + n[2] * d]; let u0 = s0; if (o.skip && pod && e === 0 && u0 < o.skip[1] - A0[0] && s0 + p > o.skip[1] - A0[0]) u0 = o.skip[1] - A0[0]; let u1 = s0 + p; if (o.skip && pod && e === 0 && u1 > o.skip[0] - A0[0] && s0 < o.skip[0] - A0[0]) u1 = o.skip[0] - A0[0];
        if (s0 + a < u0 || s0 + p - a > u1) { T.dort(Q(u0, 0, y0), Q(u1, 0, y0), Q(u1, 0, y1), Q(u0, 0, y1), n, G1); continue; }
        T.dort(Q(u0, 0, y0), Q(s0 + a, 0, y0), Q(s0 + a, 0, y1), Q(u0, 0, y1), n, G1); T.dort(Q(s0 + p - a, 0, y0), Q(u1, 0, y0), Q(u1, 0, y1), Q(s0 + p - a, 0, y1), n, G1);
        T_.duvar.dort(Q(s0 + a, -g, y0), Q(s0 + p - a, -g, y0), Q(s0 + p - a, -g, y1), Q(s0 + a, -g, y1), n, kar(r2, 1, .8)); for (const [s, q] of [[s0 + a, 1], [s0 + p - a, -1]]) T_.duvar.dort(Q(s, -g, y0), Q(s, 0, y0), Q(s, 0, y1), Q(s, -g, y1), [dx * q, 0, dz * q], kar(r1, .8, .6));
        const kapi = bal || f === 0, alt = kapi ? .05 : f === 1 ? .62 : .36, ust = kapi ? 2.46 : 2.78, c = Q(sc, -g + .03, y0 + (alt + ust) / 2); if (f > 0 || e !== 2 || i % 3) pen(c[0], c[1], c[2], ww - .06, ust - alt, n, kapi ? 1 : 0);
        if (bal && (N < 4 || i % 2 === 0 || N > 5)) T_.spot.push(new THREE.Matrix4().setPosition(tmp.set(...Q(sc, .95, y1 - .612)).applyMatrix4(m)));
        if (pod && f === 0 && on && i) { const k = Q(s0, .05, 2.35); if (!(o.skip && e === 0 && k[0] > o.skip[0] - .3 && k[0] < o.skip[1] + .3)) T_.koni.push(kon(...k, n)); }
        if (bal && i && i === N >> 1 && N * p > 7) { const b0 = Q(s0, 0, y0), b1 = Q(s0, 1.35, y0), b2 = Q(s0, 1.35, y1), b3 = Q(s0, 0, y1); for (const s of [1, -1]) T_.duvar.dort(b0, b1, b2, b3, [dx * s, 0, dz * s], CEPHE.koyu); } /* iki dairenin balkonunu ayıran koyu perde */
        if (bal && i % 2 && r3() < .55) { const q = Q(sc, .85, y0 + .1); T_.bmob.push([tmp.set(...q).applyMatrix4(m).clone(), (o.yazi ? PI / 2 : 0) + (r3() - .5) * .6]); }
        if (bal && rr() < .42) { const q = Q(s0 + p * (.2 + rr() * .6), .75, y0 + .12); T_.balkon.push([tmp.set(...q).applyMatrix4(m).clone(), rr()]); }
      }
    }
  }
  // bantlar: kat f hizasında, altındaki katın çokgenini izler
  const yum = (a, b, x) => smooth(a, b, x);
  for (let f = 2; f <= KATS; f++) {
    const P = cok(f - 1), Pn = f < KATS ? cok(f) : null, ter = !Pn || JSON.stringify(P) !== JSON.stringify(Pn), y = KATY(f), srk = o.surek(f);
    const tip = t => t === 'b' ? 1.75 : t === 'u' ? .5 : srk && t !== 'k' ? .36 : -.1;
    // Terasın altındaki bant öne taşar ve düz gider; ardından sıradaki balkonla dalgalanır
    const SIN = [false, true].map(k => { if (f === 2 || f === KATS) return null; const a0 = sin(k ? o.ar : o.on, f - 1), a1 = sin(k ? o.ar : o.on, f); if (a1 - a0 < .05) return -999; const z = o.zon.find(q => a1 > q[0] + .4 && a1 < q[1]); return z && z[2] === 'b' ? z[1] : a1; });
    const hw = .75, sap = (x, k) => { if (f === 2) return 2; if (f === KATS) return 1.8; const X0 = SIN[k ? 1 : 0], t = q => q < X0 ? 1.55 : tip(bolK(f, q, k)); let v = t(x); for (const z of [...o.zon.slice(1).map(q => q[0]), X0]) if (Math.abs(x - z) < hw) v = lerp(t(z - hw), t(z + hw), yum(-hw, hw, x - z)); return v; };
    const hat = []; const N = P.length, ed = P.map((a, i) => { const b = P[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, d, n: [-d[1], d[0]], duz: Math.abs(d[0]) > .5 }; }), of = (e, x) => { if (e.duz) return sap(x, e.d[0] < 0); const uc = e.a[0] > R - .1; if (f === 2) return uc ? 1 : 1.7; if (uc) return f === KATS ? 1.4 : .6; const i = P.findIndex(q => q === e.a); return !Pn || Math.abs((Pn[i]?.[0] ?? 0) - P[i][0]) > .05 || Pn.length !== P.length ? 2.1 : .75; };
    for (let i = 0; i < N; i++) {
      const e = ed[i], q = ed[(i + 1) % N], rq = 1.7, pr = ed[(i + N - 1) % N], dis = (a, b) => a.d[0] * b.d[1] - a.d[1] * b.d[0] < 0, bas = dis(pr, e) ? rq : 0, son = dis(e, q) ? rq : 0; // köşe yarıçapı
      const X = s => e.a[0] + e.d[0] * s, S = [bas * .0, e.L]; const ek = [0]; for (const z of [...o.zon.map(q => q[0]), SIN[e.d[0] < 0 ? 1 : 0] ?? -999]) { const s = (z - e.a[0]) * e.d[0]; if (e.duz) for (let k = -4; k <= 4; k++) { const t = s + k * hw / 4; if (t > .4 && t < e.L - .4) ek.push(t); } } ek.push(e.L); ek.sort((a, b) => a - b);
      const uz = s => { const v = of(e, X(s)); return v; }, ob = of(pr, pr.b[0]), os = of(q, q.a[0]);
      for (const s of ek) { // dış köşe payı: kenarın iki ucunda komşu kenarın taşması kadar uzar, sonra yuvarlanır
        let t = s; if (s === 0) t = dis(pr, e) ? -ob + Math.min(rq, Math.max(.05, ob)) : ob; if (s === e.L) t = dis(e, q) ? e.L + os - Math.min(rq, Math.max(.05, os)) : e.L - os; const v = uz(clamp(s, 0, e.L)), w = clamp(t, 0, e.L); hat.push([X(t) + e.n[0] * v, e.a[1] + e.d[1] * t + e.n[1] * v, e.n, [X(w), e.a[1] + e.d[1] * w], v]);
        if (s === e.L && dis(e, q) && os > .2) { const v2 = os, rk = Math.min(rq, Math.max(.05, os)), c = [e.b[0] + e.n[0] * (v - rk) + e.d[0] * (os - rk), e.b[1] + e.n[1] * (v - rk) + e.d[1] * (os - rk)]; for (let k = 1; k < 7; k++) { const a = k / 7 * PI / 2, nn = [e.n[0] * Math.cos(a) + e.d[0] * Math.sin(a), e.n[1] * Math.cos(a) + e.d[1] * Math.sin(a)]; hat.push([c[0] + nn[0] * rk, c[1] + nn[1] * rk, nn, e.b, Math.min(v, v2)]); } }
      }
    }
    const b0 = y - (ter ? .72 : .6), b1 = y + (ter || f === 2 ? .34 : .24), kv = .1, M_ = hat.length; for (let i = 0; i < M_; i++) { let a = i, b = i; for (let k = 0; k < 4 && Math.hypot(hat[a][0] - hat[i][0], hat[a][1] - hat[i][1]) < .04; k++) a = (a + M_ - 1) % M_; for (let k = 0; k < 4 && Math.hypot(hat[b][0] - hat[i][0], hat[b][1] - hat[i][1]) < .04; k++) b = (b + 1) % M_; const L = Math.hypot(hat[b][0] - hat[a][0], hat[b][1] - hat[a][1]) || 1, q = [-(hat[b][1] - hat[a][1]) / L, (hat[b][0] - hat[a][0]) / L], e = hat[i][2]; hat[i][5] = q[0] * e[0] + q[1] * e[1] > .55 ? q : e; } for (const h of hat) h[2] = h[5]; /* dalgada normal de döner */ // profil: altı ve üstü yumuşak dönen bant
    for (let i = 0; i < M_; i++) {
      const A0 = hat[i], B0 = hat[(i + 1) % M_]; if (A0[4] < 0 && B0[4] < 0) continue; const p = (q, d, yy) => [q[0] - q[2][0] * d, yy, q[1] - q[2][1] * d], n = (q, v) => [q[2][0] * Math.sqrt(1 - v * v), v, q[2][1] * Math.sqrt(1 - v * v)], c = CEPHE.bant;
      const pr = [[.34, b0, -.75], [.06, b0 + .30, -.35], [0, b0 + .38, 0], [0, b1 - kv, .1], [kv, b1, .8]]; for (let k = 0; k < 4; k++) { const a = p(A0, pr[k][0], pr[k][1]), b = p(B0, pr[k][0], pr[k][1]), d = p(A0, pr[k + 1][0], pr[k + 1][1]), e = p(B0, pr[k + 1][0], pr[k + 1][1]); const nv = (pr[k][2] + pr[k + 1][2]) / 2; T_.bant.ser(a, b, e, d, n(A0, nv), n(B0, nv), c); }
      const ia = [A0[3][0], b0 + .01, A0[3][1]], ib = [B0[3][0], b0 + .01, B0[3][1]], ta = [A0[3][0], b1 - .02, A0[3][1]], tb = [B0[3][0], b1 - .02, B0[3][1]]; T_.sofit.dort(p(A0, .34, b0), p(B0, .34, b0), ib, ia, [0, -1, 0], kar(f === 2 ? CEPHE.sof : CEPHE.sof2, 1, .7)); const gz = A0[4] > 1 && B0[4] > 1; T_.bant.dort(p(A0, kv, b1), p(B0, kv, b1), gz ? p(B0, .42, b1) : [tb[0], b1, tb[2]], gz ? p(A0, .42, b1) : [ta[0], b1, ta[2]], [0, 1, 0], c); if (gz) T_.zemin.dort(p(A0, .42, b1 - .01), p(B0, .42, b1 - .01), tb, ta, [0, 1, 0], CEPHE.zem);
      if (f < KATS && A0[4] > .55 && B0[4] > .55 && (f > 2 || Math.abs(A0[2][1]) < .5 || [A0, B0].every(q => o.zon.some(z => z[2] === 'b' && q[0] > z[0] - .3 && q[0] < z[1] + .3) || q[0] < sin(q[1] > zm ? o.on : o.ar, 2) - .5))) { const q0 = p(A0, .16, b1), q1 = p(B0, .16, b1); T_.cam.ser(q0, q1, [q1[0], b1 + .95, q1[2]], [q0[0], b1 + .95, q0[2]], n(A0, 0), n(B0, 0), CEPHE.bant); const h = (q, e, yy) => p(q, e, yy), k = CEPHE.koyu; T_.duvar.ser(h(A0, .13, b1 + .93), h(B0, .13, b1 + .93), h(B0, .13, b1 + 1), h(A0, .13, b1 + 1), n(A0, 0), n(B0, 0), k); T_.duvar.dort(h(A0, .13, b1 + 1), h(B0, .13, b1 + 1), h(B0, .2, b1 + 1), h(A0, .2, b1 + 1), [0, 1, 0], k); if (i % 3 === 0) T_.duvar.ser(h(A0, .14, b1), [h(A0, .14, b1)[0] + A0[2][1] * -.05, b1, h(A0, .14, b1)[2] + A0[2][0] * .05], [h(A0, .14, b1)[0] + A0[2][1] * -.05, b1 + .95, h(A0, .14, b1)[2] + A0[2][0] * .05], h(A0, .14, b1 + .95), n(A0, 0), n(A0, 0), k); } // korkuluk camı, küpeşte, dikme
    }
    // teras döşemesi, kenar bitkileri ve oturma takımları
    if (ter) {
      const [a, , , b] = P, ya = b1 - .015, yz = (x0, x1, z0, z1) => { if (x1 - x0 > .05) T_.zemin.dort([x0, ya, z0], [x1, ya, z0], [x1, ya, z1], [x0, ya, z1], [0, 1, 0], f === KATS ? CEPHE.cati : CEPHE.zem); }; yz(a[0], R, zm, zf); yz(b[0], R, zb, zm);
      if (Pn) for (const [x0, x1, z0, z1, s] of [[a[0], Pn[0][0], zm, zf, 1], [b[0], Pn[3][0], zb, zm, -1]]) { const g = x1 - x0; if (g < .8) continue; const dk = s > 0 ? z1 : z0; for (let x = x0 - .2; x < x1 - .3; x += 1) T_.cit.push([tmp.set(x + .5, y + .1, dk + s * 1.0).applyMatrix4(m).clone(), o.yazi ? PI / 2 : 0]); for (let z = z0 + .2; z < z1 - .4; z += 1) T_.cit.push([tmp.set(x0 - 1.35, y + .1, z + .5).applyMatrix4(m).clone(), o.yazi ? 0 : PI / 2]); if (g > 2.5) for (let x = x0 + 2; x < x1 - 1; x += 5.5) T_.teras.push([tmp.set(Math.min(x, x1 - 1.5), y + .16, (z0 + z1) / 2).applyMatrix4(m).clone(), rr()]); }
    }
  }
  // pergola ızgarası: zemin bandının altında, düz cephe bölümlerinde
  for (const z of o.zon) { const a = Math.max(z[0], cok(1)[0][0]), b = Math.min(z[1], R); for (let x = a; x < b; x += .62) if (z[2] !== 'b' && z[2] !== 'k') T_.bant.kutu(x, x + .12, 5.02, 5.3, zf + .02, zf + 1.6, CEPHE.sof, true); }
  for (const [x0, x1, z0, z1, h] of o.cati) T_.duvar.kutu(x0, x1, KATY(KATS), KATY(KATS) + h, z0, z1, CEPHE.bant);
  catiEsya(o, T_); T_.duvar.kutu(R - 22, R - 8, KATY(KATS), KATY(KATS) + 1.1, -3, 3, CEPHE.gri);
}
