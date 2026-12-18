// ---------- Uzaklığa göre ayrıntı: her kopya tek tek elenir; yakındakiler ayrıntılı, uzaktakiler yalın, iğne ucu kadar kalanlar hiç çizilmez ----------
const LODPAY = .13; // kadrajın çevresinde bırakılan pay: küçük kamera hareketlerinde liste aynı kalır
const LOD = { T: [], imza: '', say: [0, 0], bir: new THREE.Matrix4() };
// geo: yakın geometri, lo: yalın eş (yoksa hep geo), e0: yakın/uzak eşiği, e1: kaybolma eşiği (yarıçapın ekran yüksekliğinin yarısına oranı)
function lodEkle(S, geo, lo, mal, L, ad, { golge = true, renkli = null, e0 = .052, e1 = .002, oz = {} } = {}) {
  geo.computeBoundingSphere(); const b = geo.boundingSphere, N = L.length, kr = new Map(); L.forEach((m, i) => { const v = V3().copy(b.center).applyMatrix4(m), uz = Math.hypot(v.x - 20, v.z - 60) > 260 ? 140 : 22, k = uz + ':' + Math.floor(v.x / uz) + ':' + Math.floor(v.z / uz); (kr.get(k) ?? kr.set(k, []).get(k)).push({ m, i, x: v.x, y: v.y, z: v.z, R: b.radius * m.getMaxScaleOnAxis() }); });
  const M = new Float32Array(N * 16), C = renkli ? new Float32Array(N * 3) : null, K = new Float32Array(N * 4), H = []; let n = 0;
  for (const D of kr.values()) {
    const a = n; let X = 0, Y = 0, Z = 0, R = 0, mr = 0; for (const q of D) { q.m.toArray(M, n * 16); K.set([q.x, q.y, q.z, q.R], n * 4); if (C) { const c = renkli(q.i); C.set([c.r, c.g, c.b], n * 3); } X += q.x / D.length; Y += q.y / D.length; Z += q.z / D.length; n++; }
    for (const q of D) { R = Math.max(R, Math.hypot(q.x - X, q.y - Y, q.z - Z) + q.R); mr = Math.max(mr, q.R); } H.push({ a, b: n, X, Y, Z, R, mr });
  }
  const kur = (g, yalin) => { const gg = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) gg.setAttribute(k, v); gg.setIndex(g.index); for (const q of g.groups) gg.addGroup(q.start, q.count, q.materialIndex); gg.boundingSphere = g.boundingSphere; const f = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); f.setUsage(THREE.DynamicDrawUsage); gg.setAttribute('lodF', f);
    const q = new THREE.InstancedMesh(gg, lodMal(mal, yalin), N); q.name = ad; q.count = 0; if (C) { q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); q.instanceColor.setUsage(THREE.DynamicDrawUsage); } q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.receiveShadow = true; q.matrixAutoUpdate = false; q.renderOrder = 2; q.userData = { noAO: true, golge, ...oz }; S.add(q); return q; };
  const t = { ad, N, M, C, K, H, hi: kur(geo, false), lo: lo ? kur(lo, true) : null, e0, e1 }; LOD.T.push(t); return t;
}
// Geçişler ani değil: yakın ve yalın eş, eşik çevresinde piksel piksel (titreşimli) karışır; kaybolurken de aynı biçimde seyrelir
function lodMal(m, yalin) {
  const k = m.uuid + (yalin ? 'L' : 'H'); if ((LOD.mal ??= new Map()).has(k)) return LOD.mal.get(k); const c = m.clone(), ob = m.onBeforeCompile, ev = m.isMeshStandardMaterial ? ' + ev.kare * .618034' : '';
  c.defines = { ...(m.defines ?? {}), [yalin ? 'LOD_LO' : 'LOD_HI']: '' }; c.userData = m.userData;
  c.onBeforeCompile = (s, r) => { ob?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lodF; varying vec2 vLodF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLodF = lodF;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLodF;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    { float ln = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) )${ev} ), ln2 = fract( ln * 7.13 + .37 );
    #ifdef LOD_LO
      if ( ln < vLodF.x ) discard;
    #else
      if ( ln >= vLodF.x ) discard;
    #endif
      if ( ln2 >= vLodF.y ) discard; }`); };
  const ck = m.customProgramCacheKey.bind(m); c.customProgramCacheKey = () => ck() + (yalin ? 'lodL' : 'lodH'); LOD.mal.set(k, c); return c;
}
// Uzak için yalın eş: köşeler yarıçap/n boyunda karelere toplanır, çöken üçgenler atılır. Köşe verisi ortaktır, yalnız dizin yenidir
function yalinDizin(g, n) {
  g.computeBoundingSphere(); const p = g.attributes.position, nr = g.attributes.normal, tr = g.attributes.tur, ix = g.index?.array, k = n / g.boundingSphere.radius, K = new Map(), N = ix ? ix.length : p.count, D = [], kose = i => {
    let y = 0; if (nr) { const a = [nr.getX(i), nr.getY(i), nr.getZ(i)], b = a.map(Math.abs), j = b.indexOf(Math.max(...b)); y = j * 2 + (a[j] > 0 ? 1 : 0); }
    const id = [Math.round(p.getX(i) * k), Math.round(p.getY(i) * k), Math.round(p.getZ(i) * k)].join(), q = id + ':' + y + ':' + (tr ? tr.getX(i) : 0); if (!K.has(q)) K.set(q, [i, id]); return K.get(q); };
  for (let i = 0; i < N; i += 3) { const [a, b, c] = [0, 1, 2].map(j => kose(ix ? ix[i + j] : i + j)); if (a[1] !== b[1] && b[1] !== c[1] && a[1] !== c[1]) D.push(a[0], b[0], c[0]); }
  return p.count > 65535 ? new THREE.Uint32BufferAttribute(D, 1) : new THREE.Uint16BufferAttribute(D, 1);
}
function yalinEs(g, n) { if (g.groups.length) return null; const q = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) q.setAttribute(k, v); q.setIndex(yalinDizin(g, n)); return q.index.count ? q : null; }
// Var olan kopyalı nesneyi (eşya takımları) aynı düzene alır
function lodAl(S, q, o = {}) { const L = []; for (let i = 0; i < q.count; i++) { const m = new THREE.Matrix4(); q.getMatrixAt(i, m); L.push(m); } const t = lodEkle(S, q.geometry, A.zayif || TELEFON() ? yalinEs(q.geometry, 11) : null, q.material, L, 'esya', { golge: q.userData.golge, e0: .022, e1: .0042, ...o }); q.parent?.remove(q); return t; }
function lodYaz(t, hepsi, P, cx, cy, cz, tf) {
  const { M, C, K, H, hi, lo } = t, lk = (A.lodK ?? 1) * (A.mode === 'walk' && A.room !== 'bahce' ? 1.5 : 1), e0 = t.e0 * lk, e1 = t.e1, B0 = e0 * .8, B1 = e0 * 1.3, C1 = e1 * 1.8; let a = 0, b = 0;
  const D = [[hi.instanceMatrix.array, hi.instanceColor?.array, hi.geometry.attributes.lodF.array], lo ? [lo.instanceMatrix.array, lo.instanceColor?.array, lo.geometry.attributes.lodF.array] : null];
  const yaz = (yk, i, j, x, y) => { const n = j - i, [m, c, f] = D[yk ? 0 : 1], o = yk ? a : b; if (n === 1) { for (let k = 0, p = i * 16, r = o * 16; k < 16; k++) m[r + k] = M[p + k]; if (C) for (let k = 0; k < 3; k++) c[o * 3 + k] = C[i * 3 + k]; } else { m.set(M.subarray(i * 16, j * 16), o * 16); if (C) c.set(C.subarray(i * 3, j * 3), o * 3); } for (let k = 0; k < n; k++) { f[(o + k) * 2] = x; f[(o + k) * 2 + 1] = y; } if (yk) a += n; else b += n; };
  if (hepsi) yaz(!lo, 0, t.N, lo ? 0 : 1, 1);
  else { for (const h of H) h.u = Math.hypot(h.X - cx, h.Y - cy, h.Z - cz); H.sort((p, q) => p.u - q.u); /* yakından uzağa: öndeki arkadakini örter */ for (const h of H) {
    let ic = true, dis = false; for (let k = 0; k < 20; k += 4) { const d = P[k] * h.X + P[k + 1] * h.Y + P[k + 2] * h.Z + P[k + 3]; if (d < -h.R) { dis = true; break; } if (d < h.R) ic = false; } if (dis) continue;
    const d = h.u, ya = Math.max(.1, d - h.R) * tf; if (h.mr / ya < e1) continue;
    if (ic && lo && d > h.R && h.mr / ya < B0 && h.mr / ((d + h.R) * tf) > C1) { yaz(false, h.a, h.b, 0, 1); continue; }
    for (let i = h.a; i < h.b; i++) { const o = i * 4, x = K[o], y = K[o + 1], z = K[o + 2], R = K[o + 3]; if (!ic) { let ds = false; for (let k = 0; k < 20; k += 4) if (P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3] < -R) { ds = true; break; } if (ds) continue; }
      const s = R / (Math.max(.1, Math.hypot(x - cx, y - cy, z - cz)) * tf); if (s <= e1) continue; const wc = smooth(e1, C1, s); if (!lo) { yaz(true, i, i + 1, 1, wc); continue; } const wh = smooth(B0, B1, s); if (wh > .001) yaz(true, i, i + 1, wh, wc); if (wh < .999) yaz(false, i, i + 1, wh, wc); }
  } }
  for (const [q, n] of [[hi, a], [lo, b]]) if (q) { q.count = n; q.visible = n > 0; if (n) for (const [at, k] of [[q.instanceMatrix, 16], [q.instanceColor, 3], [q.geometry.attributes.lodF, 2]]) if (at) { at.clearUpdateRanges(); at.addUpdateRange(0, n * k); at.needsUpdate = true; } } LOD.say[0] += a; LOD.say[1] += b;
}
function lodGuncelle(c, hepsi = false) { // hepsi: gölge haritası için bütün kopyalar, yalın hâliyle
  const im = hepsi ? 'h' : [c.fov.toFixed(2), c.aspect.toFixed(3), A.portal ? 1 : 0, A.mode === 'walk' && A.room !== 'bahce' ? 1 : 0, A.lodK ?? 1, A.kayma > 0 ? A.kayma.toFixed(3) : 0].join(), sabit = im === LOD.imza; if (hepsi && sabit) return;
  if (sabit) { const pay = A.mode === 'site' ? Math.min(3, .004 * (A.so?.r ?? 60)) : .12; let ayni = c.position.distanceTo(LOD.p) < pay && c.quaternion.angleTo(LOD.q) < c.fov * PI / 360 * LODPAY * .7; if (ayni && A.portal) ayni = A.portal.elements.every((v, i) => Math.abs(v - LOD.po.elements[i]) < .05 * Math.max(1, Math.abs(LOD.po.elements[i]))); if (ayni) return; }
  LOD.imza = im; LOD.say = [0, 0]; (LOD.p ??= V3()).copy(c.position); (LOD.q ??= new THREE.Quaternion()).copy(c.quaternion); if (A.portal) (LOD.po ??= new THREE.Matrix4()).copy(A.portal);
  const P = new Float64Array(20); if (!hepsi) { c.updateMatrixWorld(); LOD.f ??= new THREE.Frustum(); LOD.f.setFromProjectionMatrix((LOD.m ??= new THREE.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).premultiply(A.portal ?? LOD.bir).premultiply(LOD.kuc ??= new THREE.Matrix4().makeScale(1 / (1 + LODPAY), 1 / (1 + LODPAY), 1))); [0, 1, 2, 3, 5].forEach((k, i) => { const p = LOD.f.planes[k]; P.set([p.normal.x, p.normal.y, p.normal.z, p.constant], i * 4); }); }
  const tf = Math.tan(c.fov * PI / 360); for (const t of LOD.T) lodYaz(t, hepsi, P, c.position.x, c.position.y, c.position.z, tf);
}
