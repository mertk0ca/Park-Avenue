// ---------- Bloklar: kat kat geri çekilen kütle, dalgalı beyaz balkon bantları, pencereler ----------
// Yerel eksen: X cephe boyunca, +Z ön cephe. mir: basamaklar sağ uçta ise X aynalanır.
const KATY = f => f <= 2 ? f * 3 : 6 + (f - 2) * 3.1, KATS = 15;
const EBLOK = { // güney ucu basamaklı, dairenin bulunduğu blok (yerel eksen = dünya)
  R: 56.3, zf: 8.03, zb: -9, zm: 0, mir: 1, m: new THREE.Matrix4(), skip: [0, 13.36],
  on: [[9, -16.6], [12, -9.6], [14, 1.3], [15, 5.7]], ar: [[10, -16.6], [12, -14], [13, -9.6], [14, -3.2], [15, 3.3]],
  zon: [[-99, -9.2, 'b'], [-9.2, 2.6, 'd'], [2.6, 13.3, 'b'], [13.3, 22.6, 'k'], [22.6, 33, 'b'], [33, 43, 'd'], [43, 99, 'b']], cati: [[12.6, 24.2, .6, 7.6, 3.2]],
};
const BBLOK = (() => { const z0 = 11.6, z1 = 135.6, X = u => z1 - SZ(u), m = new THREE.Matrix4().set(0, 0, -1, SX(312) + 1.6 + 8.2, 0, 1, 0, 0, -1, 0, 0, z1, 0, 0, 0, 1); // yerel X=0 doğu ucu
  return { R: z1 - z0, zf: 8.2, zb: -8.2, zm: 0, mir: 1, m, on: [[2, 0], [4, X(1610)], [5, X(1570)], [6, X(1520)], [8, X(1440)], [10, X(1300)], [12, X(1210)], [14, X(1045)], [15, X(980)]], ar: [[2, 0], [3, X(1625)], [5, X(1575)], [7, X(1530)], [9, X(1440)], [10, X(1300)], [12, X(1210)], [14, X(1045)], [15, X(980)]],
    zon: [[-99, 9, 'b'], [9, 17, 'd'], [17, 27, 'b'], [27, 36, 'd'], [36, 45, 'b'], [45, 55, 'd'], [55, 66, 'b'], [66, 75, 'd'], [75, 85, 'b'], [85, 94, 'd'], [94, 104, 'b'], [104, 112, 'd'], [112, 199, 'b']], cati: [[105, 121.5, 1, 7.4, 3.4]], yazi: 1 }; })();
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
const CEPHE = { pil: renk('#d3c8b8'), tas: renk('#998976'), tasK: renk('#7f7163'), koyu: renk('#4a4743'), kule: renk('#3d3b3a'), gri: renk('#75726a'), ic: renk('#5d5146'), bant: renk('#f0ebe2'), sof: renk('#8a6a4c'), sof2: renk('#b9ab99'), zem: renk('#9a7d62'), cati: renk('#8b7767') };

function blokKur(o, T_) { const r3 = rng(o.yazi ? 17 : 13); // T_: ortak toplayıcılar { duvar, bant, sofit, cam, zemin, pen[], cit[], mobilya[], koni[] }
  const { R, zf, zb, zm, m } = o, rr = rng(o.yazi ? 7 : 3), sin = (L, f) => L.find(q => f < q[0])?.[1] ?? null, bol = x => o.zon.find(z => x >= z[0] && x < z[1])[2], tmp = V3(), kon = (x, y, z, n, w = 1, h = 1, e = 1) => { const d = V3(...n).transformDirection(m); return new THREE.Matrix4().compose(V3(x, y, z).applyMatrix4(m), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(d.x, d.z), 0)), V3(w, h, e)); }, pen = (x, y, z, w, h, n, tur) => { T_.pen.push([kon(x, y, z, n, w, h), tur, rr(), rr()]); dograma(kon, T_.cubuk, x, y, z, w, h, n, tur ? 0 : 1); }; // ayna dönüşümünde de ön yüz dışarı bakar
  const cok = f => { const a = sin(o.on, f), b = sin(o.ar, f); return [[a, zf], [R, zf], [R, zb], [b, zb], ...(Math.abs(a - b) > .05 ? [[b, zm], [a, zm]] : [])]; };
  // duvarlar ve pencereler
  for (let f = 0; f < KATS; f++) {
    const P = cok(f), y0 = KATY(f), y1 = KATY(f + 1), pod = f < 2;
    for (let e = 0; e < P.length; e++) {
      const A0 = P[e], B0 = P[(e + 1) % P.length], L = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), dx = (B0[0] - A0[0]) / L, dz = (B0[1] - A0[1]) / L, n = [-dz, 0, dx], on = Math.abs(dx) > .5, mod = Math.max(1, Math.round(L / 3.34)), p = L / mod;
      for (let i = 0; i < mod; i++) {
        const s0 = i * p, sc = s0 + p / 2, X = s => A0[0] + dx * s, Z = s => A0[1] + dz * s, xc = X(sc); if (o.skip && pod && e === 0 && xc > o.skip[0] && xc < o.skip[1]) { continue; }
        const zn = on ? bol(xc) : 'd', bal = !pod && zn === 'b' && on, kule = zn === 'k' && e === 0, ww = kule ? 1.15 : bal ? 2.3 : pod ? (i % 4 === 3 ? 1.1 : 1.85) : 1.55, a = (p - ww) / 2, g = .30, r1 = kule ? CEPHE.kule : pod ? CEPHE.tas : bal ? CEPHE.ic : (i + Math.floor(xc / 9)) % 3 ? CEPHE.gri : CEPHE.tasK, r2 = CEPHE.koyu, G1 = bal ? kar(r1, .86, .5) : kar(r1, .96, f % 2 ? .74 : .66);
        const Q = (s, d, y) => [X(s) + n[0] * d, y, Z(s) + n[2] * d]; let u0 = s0; if (o.skip && pod && e === 0 && u0 < o.skip[1] - A0[0] && s0 + p > o.skip[1] - A0[0]) u0 = o.skip[1] - A0[0]; let u1 = s0 + p; if (o.skip && pod && e === 0 && u1 > o.skip[0] - A0[0] && s0 < o.skip[0] - A0[0]) u1 = o.skip[0] - A0[0];
        if (s0 + a > u0) T_.duvar.dort(Q(u0, 0, y0), Q(s0 + a, 0, y0), Q(s0 + a, 0, y1), Q(u0, 0, y1), n, G1); if (u1 > s0 + p - a) T_.duvar.dort(Q(s0 + p - a, 0, y0), Q(u1, 0, y0), Q(u1, 0, y1), Q(s0 + p - a, 0, y1), n, G1);
        if (s0 + a < u0 || s0 + p - a > u1) continue; T_.duvar.dort(Q(s0 + a, -g, y0), Q(s0 + p - a, -g, y0), Q(s0 + p - a, -g, y1), Q(s0 + a, -g, y1), n, kar(r2, 1, .6)); for (const [s, q] of [[s0 + a, 1], [s0 + p - a, -1]]) T_.duvar.dort(Q(s, -g, y0), Q(s, 0, y0), Q(s, 0, y1), Q(s, -g, y1), [dx * q, 0, dz * q], kar(r1, .8, .55));
        const alt = f === 0 || bal ? .05 : pod ? .85 : .5, ust = 2.42, c = Q(sc, -g + .03, y0 + (alt + ust) / 2); if (f > 0 || e !== 2 || i % 3) pen(c[0], c[1], c[2], ww - .06, ust - alt, n, f === 0 || bal ? 1 : 0);
        // açık renk düşey dikmeler cepheyi bölümlere ayırır; balkon altlarında gömme ışık
        if (on && !bal && !kule && i % 2 === 0 && !(o.skip && pod && e === 0 && X(s0) > -.6 && X(s0) < 14)) { const e1 = .17, d1 = pod ? .12 : .22, K = kar(CEPHE.pil, .95, .72), b = [Q(s0 - e1, 0, y0), Q(s0 + e1, 0, y0), Q(s0 + e1, d1, y0), Q(s0 - e1, d1, y0)], t = b.map(q => [q[0], y1, q[2]]); T_.duvar.dort(b[3], b[2], t[2], t[3], n, K); T_.duvar.dort(b[0], b[3], t[3], t[0], [-dx, 0, -dz], K); T_.duvar.dort(b[1], b[2], t[2], t[1], [dx, 0, dz], K); }
        if (bal) T_.spot.push(new THREE.Matrix4().setPosition(tmp.set(...Q(sc, 1, y1 - .352)).applyMatrix4(m)));
        if (pod && f === 0 && on && i % 2 === 0) { const k = Q(s0 + .02, .05, 2.35); if (!(o.skip && e === 0 && k[0] > o.skip[0] - .3 && k[0] < o.skip[1] + .3)) T_.koni.push(kon(...k, n)); }
        if (bal && i % 3 === 0) { const b0 = Q(s0, 0, y0), b1 = Q(s0, 1.5, y0), b2 = Q(s0, 1.5, y1), b3 = Q(s0, 0, y1); for (const s of [1, -1]) T_.duvar.dort(b0, b1, b2, b3, [dx * s, 0, dz * s], CEPHE.koyu); }
        if (bal && i % 2 && r3() < .55) { const q = Q(s0 + p / 2, .85, y0 + .1); T_.bmob.push([tmp.set(...q).applyMatrix4(m).clone(), (o.yazi ? PI / 2 : 0) + (r3() - .5) * .6]); }
        if (!pod && !bal && !kule && on && i % 3 === 1) for (let k = 0; k < 4; k++) { const s = s0 + .12 + k * .16, b = [Q(s, 0, y0), Q(s + .06, 0, y0), Q(s + .06, .2, y0), Q(s, .2, y0)], t = b.map(q => [q[0], y1, q[2]]), c = CEPHE.sof; T_.duvar.dort(b[3], b[2], t[2], t[3], n, c); T_.duvar.dort(b[0], b[3], t[3], t[0], [-dx, 0, -dz], c); T_.duvar.dort(b[1], b[2], t[2], t[1], [dx, 0, dz], c); } // düşey ahşap lameller
        if (bal && rr() < .5) { const q = Q(s0 + p * (.2 + rr() * .6), .75, y0 + .12); T_.balkon.push([tmp.set(...q).applyMatrix4(m).clone(), rr()]); }
      }
    }
  }
  // balkon bölümlerinin iki ucunda kat boyu açık renk perde duvar
  for (let f = 2; f < KATS; f++) { const a = sin(o.on, f), y0 = KATY(f), y1 = KATY(f + 1); for (const z of o.zon) if (z[0] > a + .6 && z[0] < R - .6) { const q = f % 2 ? .55 : .75, K = kar(CEPHE.pil, .92, .68); for (const [s, n] of [[-.15, -1], [.15, 1]]) T_.duvar.dort([z[0] + s, y0, zf], [z[0] + s, y0, zf + q], [z[0] + s, y1, zf + q], [z[0] + s, y1, zf], [n, 0, 0], K); T_.duvar.dort([z[0] - .15, y0, zf + q], [z[0] + .15, y0, zf + q], [z[0] + .15, y1, zf + q], [z[0] - .15, y1, zf + q], [0, 0, 1], K); } }
  // bantlar: kat f hizasında, altındaki katın çokgenini izler
  const yum = (a, b, x) => smooth(a, b, x);
  for (let f = 2; f <= KATS; f++) {
    const P = cok(f - 1), Pn = f < KATS ? cok(f) : null, ter = !Pn || JSON.stringify(P) !== JSON.stringify(Pn), tek = f % 2 === 1, y = KATY(f), tip = t => f === 2 ? (t === 'b' ? 2.1 : 1.7) : f === KATS ? (t === 'k' ? 1 : 1.5) : t === 'b' ? 1.9 : t === 'k' ? -.1 : ter ? 1.15 : tek ? -.1 : .34;
    const sap = x => { let v = tip(bol(x)); for (let i = 1; i < o.zon.length; i++) { const z = o.zon[i][0]; if (Math.abs(x - z) < 1) v = lerp(tip(o.zon[i - 1][2]), tip(o.zon[i][2]), yum(-1, 1, x - z)); } return v; };
    const hat = []; const N = P.length, ed = P.map((a, i) => { const b = P[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, d, n: [-d[1], d[0]], duz: Math.abs(d[0]) > .5 }; }), of = (e, x) => e.duz ? sap(x) : 1.5;
    for (let i = 0; i < N; i++) {
      const e = ed[i], q = ed[(i + 1) % N], rq = 1.3, pr = ed[(i + N - 1) % N], dis = (a, b) => a.d[0] * b.d[1] - a.d[1] * b.d[0] < 0, bas = dis(pr, e) ? rq : 0, son = dis(e, q) ? rq : 0; // köşe yarıçapı
      const X = s => e.a[0] + e.d[0] * s, S = [bas * .0, e.L]; const ek = [0]; for (const z of o.zon) { const s = (z[0] - e.a[0]) * e.d[0]; if (e.duz) for (let k = -4; k <= 4; k++) { const t = s + k * .25; if (t > .4 && t < e.L - .4) ek.push(t); } } ek.push(e.L); ek.sort((a, b) => a - b);
      const uz = s => { const v = of(e, X(s)); return v; }, ob = of(pr, pr.b[0]), os = of(q, q.a[0]);
      for (const s of ek) { // dış köşe payı: kenarın iki ucunda komşu kenarın taşması kadar uzar, sonra yuvarlanır
        let t = s; if (s === 0) t = dis(pr, e) ? -ob + Math.min(rq, Math.max(.05, ob)) : ob; if (s === e.L) t = dis(e, q) ? e.L + os - Math.min(rq, Math.max(.05, os)) : e.L - os; const v = uz(clamp(s, 0, e.L)), w = clamp(t, 0, e.L); hat.push([X(t) + e.n[0] * v, e.a[1] + e.d[1] * t + e.n[1] * v, e.n, [X(w), e.a[1] + e.d[1] * w], v]);
        if (s === e.L && dis(e, q) && os > .2) { const v2 = os, rk = Math.min(rq, Math.max(.05, os)), c = [e.b[0] + e.n[0] * (v - rk) + e.d[0] * (os - rk), e.b[1] + e.n[1] * (v - rk) + e.d[1] * (os - rk)]; for (let k = 1; k < 7; k++) { const a = k / 7 * PI / 2, nn = [e.n[0] * Math.cos(a) + e.d[0] * Math.sin(a), e.n[1] * Math.cos(a) + e.d[1] * Math.sin(a)]; hat.push([c[0] + nn[0] * rk, c[1] + nn[1] * rk, nn, e.b, Math.min(v, v2)]); } }
      }
    }
    const b0 = y - (f === 2 ? .3 : .34), b1 = y + (f === 2 ? .32 : .16), kv = .09, M_ = hat.length; // profil: altı ve üstü yumuşak dönen bant
    for (let i = 0; i < M_; i++) {
      const A0 = hat[i], B0 = hat[(i + 1) % M_]; if (A0[4] < 0 && B0[4] < 0) continue; const p = (q, d, yy) => [q[0] - q[2][0] * d, yy, q[1] - q[2][1] * d], n = (q, v) => [q[2][0] * Math.sqrt(1 - v * v), v, q[2][1] * Math.sqrt(1 - v * v)], c = CEPHE.bant;
      const pr = [[kv, b0, -.8], [0, b0 + kv, -.1], [0, b1 - kv, .1], [kv, b1, .8]]; for (let k = 0; k < 3; k++) { const a = p(A0, pr[k][0], pr[k][1]), b = p(B0, pr[k][0], pr[k][1]), d = p(A0, pr[k + 1][0], pr[k + 1][1]), e = p(B0, pr[k + 1][0], pr[k + 1][1]); const nv = (pr[k][2] + pr[k + 1][2]) / 2; T_.bant.ser(a, b, e, d, n(A0, nv), n(B0, nv), c); }
      const ia = [A0[3][0], b0 + .01, A0[3][1]], ib = [B0[3][0], b0 + .01, B0[3][1]], ta = [A0[3][0], b1 - .02, A0[3][1]], tb = [B0[3][0], b1 - .02, B0[3][1]]; T_.sofit.dort(p(A0, kv, b0), p(B0, kv, b0), ib, ia, [0, -1, 0], kar(f === 2 ? CEPHE.sof : CEPHE.sof2, 1, .62)); T_.zemin.dort(p(A0, kv, b1), p(B0, kv, b1), tb, ta, [0, 1, 0], CEPHE.sof2);
      if (A0[4] > 1 && B0[4] > 1 && f < KATS || ter && f < KATS && A0[4] > .6 && B0[4] > .6) { const q0 = p(A0, .16, b1), q1 = p(B0, .16, b1); T_.cam.ser(q0, q1, [q1[0], b1 + .95, q1[2]], [q0[0], b1 + .95, q0[2]], n(A0, 0), n(B0, 0), CEPHE.bant); const h = (q, e, yy) => p(q, e, yy), k = CEPHE.koyu; T_.duvar.ser(h(A0, .13, b1 + .93), h(B0, .13, b1 + .93), h(B0, .13, b1 + 1), h(A0, .13, b1 + 1), n(A0, 0), n(B0, 0), k); T_.duvar.dort(h(A0, .13, b1 + 1), h(B0, .13, b1 + 1), h(B0, .2, b1 + 1), h(A0, .2, b1 + 1), [0, 1, 0], k); if (i % 3 === 0) T_.duvar.ser(h(A0, .14, b1), [h(A0, .14, b1)[0] + A0[2][1] * -.05, b1, h(A0, .14, b1)[2] + A0[2][0] * .05], [h(A0, .14, b1)[0] + A0[2][1] * -.05, b1 + .95, h(A0, .14, b1)[2] + A0[2][0] * .05], h(A0, .14, b1 + .95), n(A0, 0), n(A0, 0), k); } // korkuluk camı, küpeşte, dikme
    }
    // teras döşemesi, kenar bitkileri ve oturma takımları
    if (ter) {
      const [a, , , b] = P, ya = b1 - .015, yz = (x0, x1, z0, z1) => { if (x1 - x0 > .05) T_.zemin.dort([x0, ya, z0], [x1, ya, z0], [x1, ya, z1], [x0, ya, z1], [0, 1, 0], f === KATS ? CEPHE.cati : CEPHE.zem); }; yz(a[0], R, zm, zf); yz(b[0], R, zb, zm);
      if (Pn) for (const [x0, x1, z0, z1, s] of [[a[0], Pn[0][0], zm, zf, 1], [b[0], Pn[3][0], zb, zm, -1]]) { const g = x1 - x0; if (g < .8) continue; const dk = s > 0 ? z1 : z0; for (let x = x0 - .2; x < x1 - .3; x += 1) T_.cit.push([tmp.set(x + .5, y + .1, dk + s * .45).applyMatrix4(m).clone(), o.yazi ? PI / 2 : 0]); for (let z = z0 + .2; z < z1 - .4; z += 1) T_.cit.push([tmp.set(x0 - .55, y + .1, z + .5).applyMatrix4(m).clone(), o.yazi ? 0 : PI / 2]); if (g > 2.5) for (let x = x0 + 2; x < x1 - 1; x += 5.5) T_.teras.push([tmp.set(Math.min(x, x1 - 1.5), y + .16, (z0 + z1) / 2).applyMatrix4(m).clone(), rr()]); }
    }
  }
  // pergola ızgarası: zemin bandının altında, düz cephe bölümlerinde
  for (const z of o.zon) if (z[2] !== 'b') { const a = Math.max(z[0], cok(1)[0][0]), b = Math.min(z[1], R); for (let x = a; x < b; x += .62) T_.bant.kutu(x, x + .12, 5.42, 5.66, zf + .02, zf + 1.6, CEPHE.sof, true); }
  for (const [x0, x1, z0, z1, h] of o.cati) T_.duvar.kutu(x0, x1, KATY(KATS), KATY(KATS) + h, z0 - 1, z1, CEPHE.kule);
  catiEsya(o, T_); T_.duvar.kutu(R - 22, R - 8, KATY(KATS), KATY(KATS) + 1.1, -3, 3, CEPHE.gri);
}
