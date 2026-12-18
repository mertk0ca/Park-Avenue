// ---------- Kuşlar: tek çizim çağrısı; uçuş, sürü düzeni ve kanat çırpma köşe gölgelendiricisinde, işlemciye yük binmez ----------
// Az sayıda kuş, çatıların (en yüksek 55 m) üstünde döner; sürüler kadraja arada girip çıkar, rotalar duvarlara değmez
const SURULER = [ // n, düzen, merkez x z, yarıçap x z, yükseklik, hız m/sn, yön, başlangıç açısı, kanat açıklığı, çırpma/sn, süzülme, renk
  { n: 8, v: 0, c: [40, 42], r: [95, 76], y: 66, h: 10, s: -1, a: 1.1, k: 1.2, f: 3.4, g: .3, t: .10, d: 10 }, // çatıların üstünde dönen seyrek sürü
  { n: 7, v: 1, c: [35, 45], r: [150, 115], y: 76, h: 11, s: 1, a: -2.0, k: 2.0, f: 1.4, g: .55, t: .14 }, // leylekler, V düzeni
  { n: 2, v: 2, c: [42, 42], r: [42, 34], y: 72, h: 7, s: 1, a: 0, k: 1.8, f: 1.1, g: .9, t: .12 }, // süzülen yalnız kuşlar
];
function kuslar(S) {
  const g = new THREE.InstancedBufferGeometry(), P = [], uc = (...q) => { for (const p of q) P.push(...p); }, r = rng(71);
  const B = [0, 0, -.34], T = [0, .05, -.06], D = [0, -.05, -.06], K = [0, .01, .2]; for (const s of [-1, 1]) { const Y = [.06 * s, 0, -.06]; uc(B, Y, T, B, D, Y, K, T, Y, K, Y, D); uc(K, [.07 * s, 0, .35], [0, 0, .33]); const a = [.04 * s, .01, -.14], b = [.04 * s, .01, .07], c = [.25 * s, .01, -.18], d = [.25 * s, .01, .03], e = [.5 * s, .01, .0]; uc(a, c, b, b, c, d, c, e, d); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const k0 = [], k1 = [], k2 = [], k3 = []; let n = 0;
  for (const q of SURULER) for (let i = 0; i < q.n; i++, n++) {
    const R = (q.r[0] + q.r[1]) / 2, j = Math.ceil(i / 2), yan = q.v === 1 ? (i % 2 ? 1 : -1) * j * 1.75 + (r() - .5) * .5 : q.v ? (r() - .5) * 46 : (r() + r() - 1) * q.d, geri = q.v === 1 ? j * 1.9 + (r() - .5) * .6 : q.v ? i * 88 : (r() + r() - 1) * q.d * 1.5;
    k0.push(q.r[0], q.r[1], q.y, q.s * q.h / R); k1.push(yan, geri / q.h, q.v === 1 ? (r() - .5) * .8 : q.v ? (r() - .5) * 16 : (r() - .5) * q.d * .7, r() * 6.283); k2.push(q.c[0], q.c[1], q.k * (.9 + r() * .2), q.f * (.9 + r() * .2)); k3.push(q.a, q.v ? .25 : 1.5, q.t * (.8 + r() * .4), q.g);
  }
  [k0, k1, k2, k3].forEach((k, i) => g.setAttribute('k' + i, new THREE.InstancedBufferAttribute(new Float32Array(k), 4))); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(V3(), 1e4);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { zm: A.zamanU, hor: SKYU.hor, zen: SKYU.zen, sunC: SKYU.sunC, sunD: SKYU.sunD, kz: SKYU.kz, star: SKYU.star }, vertexShader: `
attribute vec4 k0, k1, k2, k3; uniform float zm, star; varying vec3 vN; varying float vT, vU;
vec3 yol( float t ) { float a = k3.x + t * k0.w; return vec3( k2.x + k0.x * cos( a ), k0.z + 2.5 * sin( a * 3. + k3.x ), k2.y + k0.y * sin( a ) ); }
void main() {
  float t = zm - k1.y, f = k1.w; vec3 p = yol( t ), n = normalize( yol( t + .4 ) - p ), r = normalize( cross( n, vec3( 0., 1., 0. ) ) ), u = cross( r, n );
  p += r * k1.x + u * k1.z + k3.y * vec3( sin( zm * .7 + f * 7. ), .6 * sin( zm * .9 + f * 11. ), cos( zm * .6 + f * 5. ) );
  float y = sign( k0.w ) * .22; vec3 r2 = r * cos( y ) - u * sin( y ), u2 = u * cos( y ) + r * sin( y ); /* dönüşe yatar */
  float cir = smoothstep( k3.w - .25, k3.w + .25, .5 + .5 * sin( zm * .45 + f * 3. ) ), x = abs( position.x ), w = zm * k2.w * 6.2832 + f; // arada çırpmayı bırakıp süzülür
  float a1 = .12 + cir * .62 * sin( w ), a2 = -.10 + cir * .55 * sin( w - 1.1 ), i = min( x, .25 ), o = max( x - .25, 0. ), s = sign( position.x );
  vec3 q = vec3( s * ( i * cos( a1 ) + o * cos( a1 + a2 ) ), position.y + i * sin( a1 ) + o * sin( a1 + a2 ), position.z );
  vN = normalize( u2 - r2 * s * sin( a1 ) * step( .05, x ) ); vT = k3.z * ( x > .3 ? .6 : 1. ); p += ( r2 * q.x + u2 * q.y - n * q.z ) * k2.z * ( 1. + min( length( p - cameraPosition ), 500. ) * .0025 ) * step( star, .35 ); /* gece kuş uçmaz; uzaktaki biraz iri çizilir ki seçilsin */
  vec4 v = viewMatrix * vec4( p, 1. ); vU = length( v.xyz ); gl_Position = projectionMatrix * v; }`, fragmentShader: `
uniform vec3 hor, zen, sunC, sunD; uniform float kz; varying vec3 vN; varying float vT, vU;
void main() { float l = abs( dot( normalize( vN ), sunD ) ); vec3 c = vT * ( hor * .55 + zen * .25 + sunC * ( .15 + .65 * l ) ); gl_FragColor = vec4( mix( c, hor * .85 + zen * .15, 1. - exp( -vU * .0007 ) ) * kz, 2. ); /* alfa 2: kenar yumuşatma kuşu silmesin */ }` });
  const o = new THREE.Mesh(g, m); o.name = 'kus'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 3; o.userData = { noAO: true, golge: false }; S.add(o);
  (A.aracLod ??= []).push(() => { o.visible = !A.durgun && (A.mode === 'site' || !!A.ucus || A.mode === 'walk' && A.room === 'bahce'); }); /* içeride zaman durur: havada asılı kuş görünmez */
}
