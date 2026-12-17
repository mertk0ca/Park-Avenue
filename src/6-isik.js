// ---------- Dolaylı ışık: önceden hesaplanmış veri yok, hepsi ekran kartında kapalı formülle ----------
// Pencereler dikdörtgen yüzey kaynağı, lambalar gerçek yerlerinde nokta/spot, güneş vurduğu yerden seker; son sekmeler odanın altı
// yüzeyinin renkli ışımasıyla (radyozite) eklenir. Rastgele örnekleme olmadığı için gürültü ve leke oluşmaz.
// Kümeler: 0 gökyüzü (pencere), 1 penceresiz mekân lambaları (gündüz de yanar), 2 diğer lambalar, 3 güneşin sekmesi.
const GI = { X: 120, Z: 74, Y: 24, KX: 8, KY: 6, d: .11, y0: .06, dy: .116, w: Array.from({ length: 4 }, () => new THREE.Vector3()), odalar: [] };
const GIT = { x: GI.X * GI.KX, y: GI.Z * GI.KY };
const ODA = [ // ad, kat, iç kutu x0 x1 z0 z1, tavan, zemin türü, kutunun içinde kalan duvar kütleleri
  ['salon', 0, 3.69, 13.06, .25, 7.86, 2.7, 'ahsap', [[3.69, 5.42, 0, 2.44], [3.69, 6.18, 3.68, 3.78]]], ['wc', 0, 3.68, 5.38, .25, 2.4, 2.4, 'tas', []], ['oda3', 0, .24, 3.58, 2.5, 7.86, 2.7, 'ahsap', []], ['banyo4', 0, .24, 3.58, .25, 2.4, 2.4, 'tas', []],
  ['oda5', 1, .3, 3.6, .25, 7.86, 2.7, 'ahsap', [[3.1, 3.7, 0, 2.2]]], ['banyo6', 1, 3.14, 6.1, .25, 2.19, 2.4, 'tas', []], ['banyo10', 1, 6.18, 8.75, .25, 2.19, 2.4, 'tas', []], ['camasir', 1, 8.85, 9.72, .25, 2.2, 2.4, 'tas', []],
  ['oda7', 1, 3.7, 6.96, 3.71, 7.86, 2.7, 'ahsap', []], ['oda8', 1, 7.06, 9.97, 3.71, 7.86, 2.7, 'ahsap', []], ['oda9', 1, 10.07, 13.06, 2.8, 7.86, 2.7, 'ahsap', [[10, 11.34, 2.7, 3.66]]], ['hol', 1, 3.7, 13.06, .25, 3.6, 2.5, 'ahsap', [[3, 8.8, 0, 2.2], [8.8, 9.7, 0, 2.2], [11.36, 13.1, 2.75, 3.7]]],
];
const YANSI = { tas: [.48, .45, .40], ahsap: [.22, .19, .155], duvar: [.64, .62, .58], tavan: [.78, .77, .74] };
const LGUC = { emSpot: 62, emStrip: 3.6, emSoft: 1.7, emW: 5.2, emStair: 1.5, emLamba: 9, shade: 4 };
const PENC = [], LAMBA = [];
// Döşenen her ışıklı parça kaynak listesine girer; sahnede görünen lamba ile ışığın kaynağı hep aynı yerdedir
function lambaTopla(K, y = 0, m = null) {
  for (const l of K.lam) { const c = l.c.clone(), s = l.s.clone(); if (m) { const e = s.clone(), a = m.elements; c.applyMatrix4(m); s.set(Math.abs(a[0]) * e.x + Math.abs(a[8]) * e.z, e.y, Math.abs(a[2]) * e.x + Math.abs(a[10]) * e.z); } c.y += y; LAMBA.push({ ...l, c, s }); }
  for (const k of K.kutle) KUTU.push([...k.slice(0, 4), k[4] + y, k[5] + y]);
  for (const { k, m: ms } of K.reps.values()) for (const q of ms) lambaTopla(k, y, m ? m.clone().multiply(q) : q);
}
// Işığı kesen büyük mobilyalar: [alt, üst] yükseklikleri; yatay ölçü parçanın kendisinden okunur
const KUTLE = { sofa: [.06, .5], tub: [.1, .42], bed: [.12, .42], coffee: [.3, .4], dining: [.68, .76], desk: [.68, .76], console: [.6, .8], wardrobe: [0, 2.4], kitaplik: [0, 2.4], yazihane: [.1, .74], tvWall: [.22, .42], vanity: [.56, .84], toilet: [.15, .4] };
for (const [ad, yy] of Object.entries(KUTLE)) { const f = F[ad]; if (f) F[ad] = (K, ...a) => { const e = K.kut, b = K.kut = new THREE.Box3(), y = K.m.elements[13]; f.call(F, K, ...a); K.kut = e; if (!b.isEmpty()) { const p = .07; K.kutle.push([b.min.x + p, b.min.z + p, b.max.x - p, b.max.z - p, y + yy[0], y + yy[1]]); } }; } const KUTU = [];
// Duvara yaslı gizli LED'lerin hesap noktası duvardan biraz öne alınır; yoksa ışık yüzeye yandan gelir ve yıkama görünmez
for (const ad of ['vanity']) { const f = F[ad]; if (f) F[ad] = (K, ...a) => { const n = K.lam.length, e = K.m.elements; f.call(F, K, ...a); for (const l of K.lam.slice(n)) if (l.role === 'emStrip') { l.c.x += e[8] * .15; l.c.z += e[10] * .15; l.guc = 1.5; } }; }
// --- kapalı formüller (gölgelendiricideki karşılıklarıyla aynı) ---
const dikAci = (a, b, d) => Math.atan(a * b / (d * Math.sqrt(a * a + b * b + d * d)));
// Kendi ekseninde (u,v) duran dikdörtgen: [katı açı, vektör ışınım u, v, n]; d: düzleme uzaklık
function dikd(u0, u1, v0, v1, d) {
  d = Math.max(d, .03); const O = dikAci(u1, v1, d) - dikAci(u0, v1, d) - dikAci(u1, v0, d) + dikAci(u0, v0, d), L = (a, b, c) => { const r = 1 / Math.hypot(c, d); return r * (Math.atan(b * r) - Math.atan(a * r)); };
  const su = L(v0, v1, u0) - L(v0, v1, u1), sv = L(u0, u1, v0) - L(u0, u1, v1), sn = .5 * (u1 * L(v0, v1, u1) - u0 * L(v0, v1, u0) + v1 * L(u0, u1, v1) - v0 * L(u0, u1, v0)); return [O, .5 * d * su, .5 * d * sv, sn];
}
const engel = (px, pz, qx, qz, ks) => { let v = 1; for (const [a, b, c, e] of ks) { const dx = qx - px || 1e-5, dz = qz - pz || 1e-5, t0 = (a - px) / dx, t1 = (b - px) / dx, t2 = (c - pz) / dz, t3 = (e - pz) / dz, g = Math.max(0, Math.min(t0, t1), Math.min(t2, t3)), h = Math.min(1, Math.max(t0, t1), Math.max(t2, t3)); v *= 1 - smooth(0, .45, Math.max(0, h - g) * Math.hypot(dx, dz)); } return v; };
// Tek kaynağın noktaya verdiği ışınım: [E, yön x, y, z] (yön E ile çarpılı)
function kaynak(l, x, y, z, ks) {
  if (l.tip === 0) { const r = dikd(l.p[0] - l.h[0] - x, l.p[0] + l.h[0] - x, l.p[1] - l.h[1] - y, l.p[1] + l.h[1] - y, l.p[2] - z), n = Math.hypot(r[1], r[2], r[3]) || 1e-6, k = l.I * engel(x, z, l.p[0], l.p[2], ks) * (.55 + .6 * smooth(-.6, .5, r[2] / n)); return [r[0] * k, r[1] * k, r[2] * k, r[3] * k]; }
  const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, q = dx * dx + dy * dy + dz * dz, r = Math.sqrt(q) + 1e-4; let E;
  if (l.tip === 1) E = Math.pow(Math.max(dy / r, 0), l.n) / (q + l.s); else if (l.tip === 2) E = 1 / (q + l.s); else E = smooth(-.1, .6, -dy / r) * 5 / (q + .02) + Math.max(dy / r + .1, 0) * .2 / (q + .16);
  E *= l.I * engel(x, z, l.p[0], l.p[2], ks); return [E, E * dx / r, E * dy / r, E * dz / r];
}
const YUZ = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]; // eksen, içe bakan yön
function yuzIsima(o, f, x, y, z) { // yüzün ışıması 1 iken noktaya gelen ışık
  const p = [x, y, z], [a, s] = YUZ[f], u = (a + 1) % 3, v = (a + 2) % 3, b = o.b, r = dikd(b[u][0] - p[u], b[u][1] - p[u], b[v][0] - p[v], b[v][1] - p[v], s > 0 ? p[a] - b[a][0] : b[a][1] - p[a]), w = [r[0], 0, 0, 0]; w[1 + u] = r[1]; w[1 + v] = r[2]; w[1 + a] = -s * r[3]; return w;
}
function isikKur() {
  for (const [a, b, y0, y1] of PENC) { const n = b - a > 1.4 ? 3 : 2, w = (b - a - .1) / n; for (let i = 0; i < n; i++) LAMBA.push({ role: 'pencere', c: V3(a + .05 + w * (i + .5), (y0 + y1) / 2, 7.9), s: V3(w, y1 - y0 - .1, 0) }); }
  const R = A.R, veri = []; GI.odalar = ODA.map(([ad, kat, x0, x1, z0, z1, h, zemin, ks]) => {
    const Y = kat * F2, o = { ad, kat, b: [[x0, x1], [Y, Y + h], [z0, z1]], ks, l: [] }, hep = ['wc', 'banyo4', 'banyo6', 'banyo10', 'camasir', 'hol'].includes(ad), du = YANSI.duvar; o.ro = [du, du, YANSI[zemin], YANSI.tavan, du, du];
    for (const l of LAMBA) { if ((l.c.y > 2.9 ? 1 : 0) !== kat) continue; const r = roomAt(l.c.x, l.c.y, Math.min(l.c.z, 7.95)); if ((r === 'mutfak' ? 'salon' : r) !== ad) continue;
      const p = [l.c.x, l.c.y, l.c.z], s = l.s, alan = 2 * (s.x * s.y + s.y * s.z + s.x * s.z), G = LGUC[l.role];
      if (l.role === 'pencere') { o.l.push({ tip: 0, p, h: [s.x / 2, s.y / 2], I: .3, g: 0, s: 0, n: 0 }); continue; } const g = hep ? 1 : 2;
      if (l.role === 'emSpot') { o.l.push({ tip: 1, p, I: G * PI / 4 * s.x * s.z * 2, g, s: .03, n: 6 }); continue; }
      const L = Math.max(s.x, s.y, s.z), e = L === s.x ? 0 : L === s.y ? 1 : 2, n = l.role === 'emStair' || L < .5 ? 1 : Math.min(16, Math.ceil(L / (l.kove ? .34 : .28))); for (let i = 0; i < n; i++) { const q = [...p]; q[e] += L * ((i + .5) / n - .5); if (l.kove) { q[0] += l.kove[0]; q[1] -= .14; q[2] += l.kove[1]; } o.l.push({ tip: l.kove ? 3 : 2, p: q, I: l.kove ? G * alan / 4 / n * .6 : l.role === 'emStrip' ? Math.min(L, 4) / n * (Math.min(s.x, s.y, s.z) < .02 && alan < .25 ? .13 : .26) * (l.guc ?? 1) : l.role === 'emStair' ? .006 : G * alan / 4 / n * (l.role === 'emSoft' ? 1.4 : .3), g, s: .016 + (L / n) ** 2 * .3, n: 0 }); } }
    // yüz örnekleri ve yüzler arası görüş katsayıları
    const et = (u, i, n) => u[0] + (u[1] - u[0]) * (i + .5) / n, ic = (x, z) => !ks.some(([a, b, c, d]) => x > a && x < b && z > c && z < d); o.or = YUZ.map(([a, s]) => { const u = (a + 1) % 3, v = (a + 2) % 3, P = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const p = []; p[a] = o.b[a][s > 0 ? 0 : 1] + s * .04; p[u] = et(o.b[u], i, 5); p[v] = et(o.b[v], j, 5); if (ic(p[0], p[2])) P.push(p); } return P; });
    o.F = o.or.map((P, f) => YUZ.map((_, g) => { if (f === g || !P.length) return 0; const [a, s] = YUZ[f]; let t = 0; for (const p of P) t += Math.max(0, yuzIsima(o, g, ...p)[1 + a] * s); return t / P.length / PI; }));
    o.ort = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) for (const y of [.5, 1.5]) { const x = et(o.b[0], i, 5), z = et(o.b[2], j, 5); if (ic(x, z)) o.ort.push([x, Y + y, z]); }
    o.yt = o.ort.map(p => YUZ.map((_, f) => yuzIsima(o, f, ...p)[0])); o.B = []; o.m = []; for (let g = 0; g < 3; g++) coz(o, o.l.filter(l => l.g === g), g, [1, 1, 1]); o.bas = veri.length / 12; for (const l of o.l) veri.push(...l.p, l.tip, l.h?.[0] ?? 0, l.h?.[1] ?? 0, l.s, l.n, l.I, l.g, 0, 0); o.son = veri.length / 12; return o;
  });
  const kv = new Float32Array(ODA.length * 16 * 8); ODA.forEach((o, i) => { let n = 0; for (const k of KUTU) { const x = (k[0] + k[2]) / 2, z = (k[1] + k[3]) / 2; if ((k[4] > 2.9 ? 1 : 0) !== o[1] || x < o[2] || x > o[3] || z < o[4] || z > o[5] || n > 14 || o[8].some(([a, b, c, d]) => x > a && x < b && z > c && z < d)) continue; kv.set([k[0], k[4], k[1], 1, k[2], k[5], k[3], 0], (i * 16 + n++) * 8); } });
  const ktl = new THREE.DataTexture(kv, 32, ODA.length, THREE.RGBAFormat, THREE.FloatType); ktl.needsUpdate = true;
  // oda kimliği haritası
  const { X, Z, KX, KY } = GI, kim = new Uint8Array(X * Z * 2); for (let k = 0; k < 2; k++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) { const r = roomAt(clamp(.055 + .11 * x, .15, 13.15), k * F2 + 1, clamp(.055 + .11 * z, .15, 7.95)), i = ODA.findIndex(o => o[0] === (r === 'mutfak' ? 'salon' : r)); kim[(k * Z + z) * X + x] = Math.max(i, 0); }
  const kt = new THREE.DataTexture(kim, X, Z * 2, THREE.RedFormat); kt.unpackAlignment = 1; kt.needsUpdate = true; const n = Math.max(1, veri.length / 12), gen = 1536, lv = new Float32Array(gen * Math.ceil(n * 3 / gen) * 4); lv.set(veri); const lt = new THREE.DataTexture(lv, gen, lv.length / gen / 4, THREE.RGBAFormat, THREE.FloatType); lt.needsUpdate = true;
  const N = ODA.length, kes = []; for (const o of GI.odalar) for (let i = 0; i < 3; i++) kes.push(new THREE.Vector4(...(o.ks[i] ?? [99, 99, 99, 99])));
  GI.isima = Array.from({ length: N * 6 }, () => new THREE.Vector3()); GI.gp = Array.from({ length: 96 }, () => new THREE.Vector4()); GI.gn = Array.from({ length: 96 }, () => new THREE.Vector4()); GI.gc = Array.from({ length: N }, () => new THREE.Vector2());
  /* Telefonların çoğu 224 değişkenden fazlasını kabul etmez; diziler bu yüzden 96 x 7'lik bir veri dokusunda durur */
  const gv = new Float32Array(96 * 8 * 4), gvT = new THREE.DataTexture(gv, 96, 8, THREE.RGBAFormat, THREE.FloatType); GI.gvYaz = () => { const z = (j, L, w = 0) => L.forEach((q, i) => { gv[(j * 96 + i) * 4] = q.x; gv[(j * 96 + i) * 4 + 1] = q.y; gv[(j * 96 + i) * 4 + 2] = q.z ?? 0; gv[(j * 96 + i) * 4 + 3] = q.w ?? w; }); z(0, GI.gp); z(1, GI.gn); z(2, GI.isima); z(3, kes); z(4, GI.odalar.map(o => V3(o.b[0][0], o.b[1][0], o.b[2][0]))); z(5, GI.odalar.map(o => V3(o.b[0][1], o.b[1][1], o.b[2][1]))); z(6, GI.odalar.map((o, i) => new THREE.Vector4(o.bas, o.son, GI.gc[i].x, GI.gc[i].y))); z(7, GI.odalar.map(o => V3(o.denge ?? 1, 0, 0))); gvT.needsUpdate = true; };
  const ort = { ktl: { value: ktl }, kim: { value: kt }, lt: { value: lt }, gv: { value: gvT }, w: { value: GI.w }, gr: { value: V3() } };
  const rt = c => new THREE.WebGLRenderTarget(GIT.x, GIT.y, { type: THREE.HalfFloatType, depthBuffer: false, count: c, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const BAS = `precision highp sampler2D; uniform sampler2D kim, lt, gv; uniform vec3 w[4], gr;
#define GV( i, j ) texelFetch( gv, ivec2( i, j ), 0 )
vec3 K0, K1; vec2 ARA, GC;
vec3 P; int oda;
void yer() { ivec2 p = ivec2( gl_FragCoord.xy ), h = p % ivec2( ${X}, ${Z} ), k = p / ivec2( ${X}, ${Z} ); int y = k.y * ${KX} + k.x, u = y / ${GI.Y}; oda = int( texelFetch( kim, ivec2( h.x, h.y + u * ${Z} ), 0 ).r * 255. + .5 ); P = vec3( ${GI.d / 2} + ${GI.d} * float( h.x ), ${GI.y0} + ${GI.dy} * float( y - u * ${GI.Y} ) + ${F2}.0 * float( u ), ${GI.d / 2} + ${GI.d} * float( h.y ) ); vec4 u0 = GV( oda, 4 ), u1 = GV( oda, 5 ), u2 = GV( oda, 6 ); K0 = u0.xyz; K1 = u1.xyz; ARA = u2.xy; GC = u2.zw; P = clamp( P, K0 + .012, K1 - .012 ); }
float da( float a, float b, float d ) { return atan( a * b / ( d * sqrt( a * a + b * b + d * d ) ) ); }
float L( float a, float b, float c, float d ) { float r = inversesqrt( c * c + d * d ); return r * ( atan( b * r ) - atan( a * r ) ); }
vec4 dikd( vec4 q, float d ) { d = max( d, .03 ); float O = da( q.y, q.w, d ) - da( q.x, q.w, d ) - da( q.y, q.z, d ) + da( q.x, q.z, d ), a = L( q.z, q.w, q.x, d ), b = L( q.z, q.w, q.y, d ), c = L( q.x, q.y, q.z, d ), e = L( q.x, q.y, q.w, d ); return vec4( O, .5 * d * ( a - b ), .5 * d * ( c - e ), .5 * ( q.y * b - q.x * a + q.w * e - q.z * c ) ); }
float engel( vec2 b ) { float v = 1.; vec2 d = b - P.xz; d += vec2( lessThan( abs( d ), vec2( 1e-5 ) ) ) * 1e-5; for ( int i = 0; i < 3; i ++ ) { vec4 k = GV( oda * 3 + i, 3 ); if ( k.x > 90. ) break; vec2 a = ( k.xz - P.xz ) / d, c = ( k.yw - P.xz ) / d, m = min( a, c ), M = max( a, c ); v *= 1. - smoothstep( 0., .45, max( 0., min( 1., min( M.x, M.y ) ) - max( 0., max( m.x, m.y ) ) ) * length( d ) ); } return v; }
`;
  const mat = fs => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: ort, vertexShader: 'void main(){ gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: BAS + fs, depthTest: false, depthWrite: false });
  const sabit = rt(4), mS = mat(`layout(location = 0) out vec4 a0; layout(location = 1) out vec4 a1; layout(location = 2) out vec4 a2; layout(location = 3) out vec4 a3; uniform sampler2D ktl;
// mobilyanın içinden geçen yol uzadıkça ışık yumuşakça kesilir
float mobilya( vec3 b ) { float v = 1.; vec3 d = b - P; float u = length( d ); d += vec3( lessThan( abs( d ), vec3( 1e-5 ) ) ) * 1e-5; for ( int i = 0; i < 15; i ++ ) { vec4 k = texelFetch( ktl, ivec2( i * 2, oda ), 0 ); if ( k.w < .5 ) break; vec3 a = ( k.xyz - P ) / d, c = ( texelFetch( ktl, ivec2( i * 2 + 1, oda ), 0 ).xyz - P ) / d, m = min( a, c ), M = max( a, c ); v *= 1. - .9 * smoothstep( 0., .3, max( 0., min( .97, min( M.x, min( M.y, M.z ) ) ) - max( 0., max( m.x, max( m.y, m.z ) ) ) ) * u ); } return v; }
void main() { yer(); vec4 g[3]; g[0] = g[1] = g[2] = vec4( 0. ); for ( int i = int( ARA.x ); i < int( ARA.y ); i ++ ) { ivec2 t = ivec2( ( i * 3 ) % ${gen}, i * 3 / ${gen} ); vec4 p = texelFetch( lt, t, 0 ), h = texelFetch( lt, t + ivec2( 1, 0 ), 0 ), c = texelFetch( lt, t + ivec2( 2, 0 ), 0 ), e; vec3 d = p.xyz - P; float v = c.x * engel( p.xz ) * mobilya( p.xyz );
    if ( p.w < .5 ) { e = dikd( vec4( d.x - h.x, d.x + h.x, d.y - h.y, d.y + h.y ), d.z ); e *= v * ( .55 + .6 * smoothstep( -.6, .5, e.z / max( length( e.yzw ), 1e-6 ) ) ); }
    else { float q = dot( d, d ), r = sqrt( q ) + 1e-4, E = p.w < 1.5 ? pow( max( d.y / r, 0. ), h.w ) / ( q + h.z ) : p.w < 2.5 ? 1. / ( q + h.z ) : smoothstep( -.1, .6, -d.y / r ) * 5. / ( q + .02 ) + max( d.y / r + .1, 0. ) * .2 / ( q + .16 ); e = v * E * vec4( 1., d / r ); }
    g[ int( c.y + .5 ) ] += e; } a0 = g[0]; a1 = g[1]; a2 = g[2];
  vec3 m = .5 * ( K0 + K1 ); float o = 0.; for ( int i = 0; i < 12; i ++ ) { float a = float( i ) * 2.39996, h = ( float( i ) + .5 ) / 12.; o += mobilya( P + vec3( cos( a ) * sqrt( 1. - h * h ), h, sin( a ) * sqrt( 1. - h * h ) ) * 2.2 ); } a3 = vec4( o / 12. ); }`);
  Object.assign(ort, Object.fromEntries([0, 1, 2, 3].map(i => ['s' + i, { value: sabit.textures[i] }]))); const son = rt(2), mC = mat(`uniform sampler2D s0, s1, s2, s3; layout(location = 0) out vec4 a0; layout(location = 1) out vec4 a1;
void main() { yer(); ivec2 p = ivec2( gl_FragCoord.xy ); const vec3 Y = vec3( .3, .6, .1 ); vec4 g = texelFetch( s0, p, 0 ), h = texelFetch( s1, p, 0 ) , k = texelFetch( s2, p, 0 ), e = vec4( 0. );
  vec3 lam = h.x * w[1] + k.x * w[2], c = g.x * w[0] + lam, b = g.yzw * dot( w[0], Y ) + h.yzw * dot( w[1], Y ) + k.yzw * dot( w[2], Y );
  for ( int i = int( GC.x ); i < int( GC.y ); i ++ ) { vec4 gP = GV( i, 0 ); vec3 d = gP.xyz - P; float q = dot( d, d ), r = sqrt( q ) + 1e-4; e += gP.w * max( .12 - dot( GV( i, 1 ).xyz, d ) / r, 0. ) / ( q + .3 ) * vec4( 1., d / r ); } c += e.x * gr; b += e.yzw * dot( gr, Y );
  float acik = .12 + .88 * texelFetch( s3, p, 0 ).x; vec3 lo = P - K0, hi = K1 - P; vec4 r; vec3 I;
  ${[0, 1, 2].map(a => { const s = 'xyz', u = s[(a + 1) % 3], v = s[(a + 2) % 3], n = s[a]; return ['lo', 'hi'].map((z, i) => `r = dikd( vec4( -lo.${u}, hi.${u}, -lo.${v}, hi.${v} ), ${z}.${n} ); I = GV( oda * 6 + ${a * 2 + i}, 2 ).xyz * acik; c += r.x * I; { float l = dot( I, Y ); b.${u} += r.y * l; b.${v} += r.z * l; b.${n} ${i ? '+' : '-'}= r.w * l; }`).join('\n  '); }).join('\n  ')}
  a0 = vec4( c * GV( oda, 7 ).x / 12.56637, 1. - dot( lam, Y ) / max( dot( c, Y ), 1e-5 ) ); a1 = vec4( b / max( dot( c, Y ), 1e-5 ), 1. ); }`);
  const o = GI.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), s = GI.s = new THREE.Scene(); o.frustumCulled = false; s.add(o); GI.c = new THREE.Camera(); GI.son = son; GI.mC = mC; GI.gr = ort.gr.value; GI.ciz = (m, t) => { const e = R.getRenderTarget(); o.material = m; R.setRenderTarget(t); R.render(s, GI.c); R.setRenderTarget(e); }; GI.yeniden = () => { GI.gvYaz(); GI.ciz(mS, sabit); }; GI.yeniden(); EV.p0 = son.textures[0]; EV.p1 = son.textures[1];
}
// Bir kaynak kümesinin yüzlerdeki ilk ışığı + yüzler arası sekmeler; g: küme
function coz(o, ls, g, renk) {
  const E = o.or.map((P, f) => { const [a, s] = YUZ[f]; let t = 0; for (const p of P) for (const l of ls) t += Math.max(0, (l.gn ? sekme(l, ...p) : kaynak(l, ...p, o.ks))[1 + a] * s); return P.length ? t / P.length : 0; });
  let B = E.map(() => [0, 0, 0]); for (let n = 0; n < 5; n++) B = E.map((e, f) => [0, 1, 2].map(c => { let t = e * renk[c] / PI; for (let q = 0; q < 6; q++) t += o.F[f][q] * B[q][c]; return t * o.ro[f][c]; })); o.B[g] = B;
  const m = [0, 0, 0]; o.ort.forEach((p, i) => { let d = 0; for (const l of ls) d += (l.gn ? sekme(l, ...p) : kaynak(l, ...p, o.ks))[0]; for (let c = 0; c < 3; c++) { m[c] += d * renk[c]; for (let f = 0; f < 6; f++) m[c] += o.yt[i][f] * B[f][c]; } }); o.m[g] = m.map(v => v / o.ort.length / 4 / PI);
}
const sekme = (l, x, y, z) => { const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, q = dx * dx + dy * dy + dz * dz, r = Math.sqrt(q) + 1e-4, E = l.I * Math.max(.12 - (l.gn[0] * dx + l.gn[1] * dy + l.gn[2] * dz) / r, 0) / (q + .3); return [E, E * dx / r, E * dy / r, E * dz / r]; };
// Güneş ışını pencereden girip nereye vuruyorsa orası yeni ışık kaynağı olur (saat değiştikçe yeniden bulunur)
function gunesSek(dir, guc) {
  let n = 0; const d = [-dir.x, -dir.y, -dir.z], RO = [.34, .29, .24]; GI.gr.set(...RO);
  GI.odalar.forEach((o, oi) => { const ls = [], bas = n; if (guc > .001 && d[2] < -.05) for (const l of o.l) if (l.tip === 0) for (const ky of [-.7, 0, .7]) { if (n >= 96) break;
    const p = [l.p[0], l.p[1] + ky * l.h[1], 7.86]; let t = 1e9, a = 1, s = 1; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-4) continue; const q = (o.b[k][d[k] > 0 ? 1 : 0] - p[k]) / d[k]; if (q > 0 && q < t) { t = q; a = k; s = d[k] > 0 ? -1 : 1; } }
    for (const [x0, x1, z0, z1] of o.ks) { const tx = [(x0 - p[0]) / d[0], (x1 - p[0]) / d[0]], tz = [(z0 - p[2]) / d[2], (z1 - p[2]) / d[2]], g = Math.max(Math.min(...tx), Math.min(...tz)), h = Math.min(Math.max(...tx), Math.max(...tz)); if (g > 0 && g < h && g < t) { t = g; a = Math.min(...tx) > Math.min(...tz) ? 0 : 2; s = d[a] > 0 ? -1 : 1; } }
    const q = p.map((v, k) => v + d[k] * t), gn = [0, 0, 0]; gn[a] = s; const I = guc * -d[2] * 4 * l.h[0] * l.h[1] / 3 * .14 / PI; ls.push({ p: q, gn, I }); GI.gp[n].set(...q, I); GI.gn[n].set(...gn, 0); n++; }
    GI.gc[oi].set(bas, n); coz(o, ls, 3, RO); });
}
function isikKaristir(dir, guc, renk) {
  if (!GI.ciz) return; gunesSek(dir, guc); GI.w[3].set(...renk); GI.gr.multiply(GI.w[3]);
  GI.odalar.forEach((o, i) => { for (let f = 0; f < 6; f++) { const v = GI.isima[i * 6 + f].set(0, 0, 0); for (let g = 0; g < 4; g++) { const b = o.B[g][f], w = GI.w[g]; v.x += b[0] * w.x; v.y += b[1] * w.y; v.z += b[2] * w.z; } } }); dengele(); GI.gvYaz(); GI.ciz(GI.mC, GI.son);
}
// Odalar arası parlaklık farkı sıkıştırılır: karanlık odadan bakınca lambalı banyo patlamaz, aydınlık salondan bakınca hol kararmaz
const odaIsik = (o, W = GI.w) => { let s = 0; for (let g = 0; g < 4; g++) { const w = W[g], m = o.m[g]; s += .3 * m[0] * w.x + .6 * m[1] * w.y + .1 * m[2] * w.z; } return Math.max(s, .004); };
function dengele() { const sa = odaIsik(GI.odalar.find(o => o.ad === 'salon')); for (const o of GI.odalar) { const b = /banyo|wc/.test(o.ad); o.denge = clamp(Math.pow(sa / odaIsik(o), b ? .92 : .72) * (b ? .92 : 1), .06, 6); } }
// Göz gibi uyum: odanın ortalama aydınlığına göre pozlama; gece biraz karanlık kalır
function pozHedef() {
  let r = A.mode === 'walk' ? (A.room ?? 'salon') : 'salon'; const dsr = A.mode === 'site' || r === 'bahce'; if (r === 'mutfak' || r === 'yemek' || dsr) r = 'salon'; const o = GI.odalar.find(q => q.ad === r); if (!o) return 1;
  // İçerisi bilerek loş: göz, loşlaştırılmamış gün ışığına göre ayarlanır, böylece bahçeden içeri girince ev birden parlamaz
  const sa = GI.odalar.find(q => q.ad === 'salon'), g = A.gece ?? 0, e = odaIsik(sa, GI.wr) * odaIsik(o) * (o.denge ?? 1) / odaIsik(sa);
  return STIL.poz / Math.pow(e, STIL.uyum) * lerp(1, STIL.geceK, g) * (dsr ? lerp(.62, 1.05, g) : A.mode === 'doll' ? lerp(1.1, 1, g) : lerp(/banyo|wc|hol|camasir/.test(r) ? .86 : .67, .68, g));
}
function pozUygula(dt) {
  const h = pozHedef(), l = Math.log(h), e = A.pozL ?? l; A.pozL = dt === undefined || Math.abs(l - e) < .002 ? l : e + (l - e) * (1 - Math.exp(-dt * 2.6)); if (A.pozL !== e) A.dirty = Math.max(A.dirty, 3);
  const p = Math.exp(A.pozL); A.R.toneMappingExposure = p; const ds = A.mode === 'site' || A.mode === 'walk' && A.room === 'bahce' ? 1 : 0; A.dsL = dt === undefined ? ds : (A.dsL ?? ds) + (ds - (A.dsL ?? ds)) * (1 - Math.exp(-dt * 2.6)); EV.dis = lerp(1.45, 1.12 * (1 + .34 * (A.gece ?? 0)), A.dsL) * Math.pow(1.0 / p, .92); SKYU.kz.value = EV.dis; EV.ek = Math.pow(1.5 / p, .8); EV.icp = lerp(A.mode === 'doll' ? lerp(3, 1, A.gece ?? 0) : 1, .9, A.dsL * (1 - (A.gece ?? 0))); /* dışarıdan da içeriden de aynı loşluk */ A.set.M.sheer.emissiveIntensity = (A.tulE ?? .15) * lerp(1, .22, A.dsL * (1 - (A.gece ?? 0))); siteIsik();
}

// Işık dokusu boşaldıysa (telefon uygulamayı arka plana alıp belleği boşaltınca olabilir) yeniden üretilir
function isikDolu() { if (!GI.son) return true; const b = new Uint16Array(4 * 16), x = Math.floor(GIT.x / 2), R = A.R; try { let t = 0; for (const [i, j] of [[x, 40], [60, 37], [x, GIT.y - 40]]) { R.readRenderTargetPixels(GI.son, i - 2, j - 2, 4, 4, b); for (let k = 0; k < 64; k++) if (k % 4 < 3) t += b[k] & 0x7fff; } return t > 0; } catch { return true; } }
const dokuDolu = () => { try { const b = new Uint8Array(64); let t = 0; for (const q of NORM.L.slice(0, 4)) { A.R.readRenderTargetPixels(q[2], 4, 4, 4, 4, b); t += b[2] + b[6]; } return t > 0; } catch { return true; } };
async function isikOnar() { if (!A.ready || A.kayip || A.onarim) return; if (!dokuDolu()) { A.onarim = true; try { await dokuYenile(); NORM.yeniden(); A.agacCek?.(); GI.yeniden(); A.shT = null; applyTime(true); A.yeniYans = true; pozSifir(); } finally { A.onarim = false; } } if (!isikDolu()) { GI.yeniden(); applyTime(true); A.yeniYans = true; pozSifir(); } A.dirty = Math.max(A.dirty, 12); }
