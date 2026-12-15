// ---------- Günün saati: güneş, gökyüzü, lambalar, yumuşak gölge ve yansıma ----------
// Bütün gölgelendiriciler tek bir ortak değer kümesini (EV) okur; kaydırıcı hareket ederken hiçbir malzeme yeniden derlenmez.
const V3_ = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BOS = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BOS.needsUpdate = true;
const EV = { p0: BOS, p1: BOS, dis: 1, ek: 1, outC: V3_(), spill: V3_(), lamp: 0, reflY: 0, reflOn: 0, glOn: 0, sh: new THREE.Vector4(), reflM: new THREE.Matrix4(), glM: new THREE.Matrix4(), refl: BOS, gl: BOS, sd: null, ucuz: 0, aoOn: 0, scr: new THREE.Vector2(1, 1), ao: BOS, aoD: BOS, aoN: BOS, kare: 0, lm: BOS, sd2: null, sm: new THREE.Matrix4(), zen: V3_(), hor: V3_(), nf: new THREE.Vector2(.05, 120), sis: .0002, zaman: 0, gk: 1 };
for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.ev = { value: EV };

(function patchTime() {
  const C = THREE.ShaderChunk;
  C.envmap_physical_pars_fragment = `
struct Ev { sampler2D p0; sampler2D p1; float dis; float ek; vec3 outC; vec3 spill; float lamp; float reflY; float reflOn; float glOn; vec4 sh; mat4 reflM; mat4 glM; sampler2D refl; sampler2D gl; sampler2DShadow sd; float ucuz; float aoOn; vec2 scr; sampler2D ao; sampler2D aoD; sampler2D aoN; float kare; sampler2D lm; sampler2DShadow sd2; mat4 sm; vec3 zen; vec3 hor; vec2 nf; float sis; float zaman; float gk; };
uniform Ev ev;
// Ortam haritası kanalları: R pencere, G lamba, B duvarlardan seken ışık
vec3 evWin = vec3( 0. ), evLam = vec3( 0. ), evDuv = vec3( 0. );
vec3 evEnv( vec3 c ) { return c.r * evWin + c.g * evLam + c.b * evDuv; }
// Işık hacmi: 11 cm aralıklı hesap noktaları (6-isik.js). Komşu odanın ışığı duvardan sızmasın diye okuma o odanın kutusuna kıstırılır.
void evHacim( vec3 p, out vec4 a, out vec3 b ) {
  vec4 k; float u = step( 2.9, p.y );
  if ( u < .5 ) k = p.x < 3.655 ? ( p.z < 2.45 ? vec4( .1, 3.63, .1, 2.42 ) : vec4( .1, 3.63, 2.5, 8. ) ) : p.x < 5.45 && p.z < 2.45 ? vec4( 3.68, 5.43, .1, 2.42 ) : vec4( p.z < 2.5 ? 5.5 : 3.68, 13.3, p.x < 5.47 ? 2.5 : .1, 8. );
  else if ( p.x < 3.1 || ( p.x < 3.65 && p.z > 2.24 ) ) k = vec4( .1, p.z < 2.28 ? 3.06 : 3.62, p.x > 3.08 ? 2.28 : .1, 8. );
  else if ( p.z > 3.66 || ( p.x > 11.33 && p.z > 2.75 ) ) k = p.x < 7.01 ? vec4( 3.68, 6.98, 3.7, 8. ) : p.x < 10.02 ? vec4( 7.04, 9.98, 3.7, 8. ) : vec4( p.z < 3.7 ? 11.37 : 10.06, 13.3, p.x > 11.35 ? 2.8 : 3.7, 8. );
  else if ( p.z < 2.24 && p.x < 8.79 ) k = p.x < 6.14 ? vec4( 3.12, 6.1, .1, 2.2 ) : vec4( 6.18, 8.75, .1, 2.2 );
  else k = vec4( p.z < 2.24 ? 8.83 : 3.7, 13.3, p.x < 8.8 ? 2.28 : .1, p.x > 11.35 ? 2.7 : 3.62 );
  vec4 i = ( k - .055 ) / .11; i = vec4( ceil( i.x ), floor( i.y ), ceil( i.z ), floor( i.w ) ); i = vec4( max( i.xz, 0. ), min( i.yw, vec2( 119., 73. ) ) );
  vec2 q = clamp( ( p.xz - .055 ) / .11, i.xy, i.zw ) + .5; float y = clamp( ( p.y - u * 3. - .06 ) / .116, 0., 23. ) + u * 24., y0 = floor( y ), f = y - y0, y1 = min( y0 + 1., u * 24. + 23. );
  vec2 c0 = ( vec2( mod( y0, 8. ) * 120., floor( y0 / 8. ) * 74. ) + q ) / vec2( 960., 444. ), c1 = ( vec2( mod( y1, 8. ) * 120., floor( y1 / 8. ) * 74. ) + q ) / vec2( 960., 444. );
  a = mix( textureLod( ev.p0, c0, 0. ), textureLod( ev.p0, c1, 0. ), f ); b = mix( textureLod( ev.p1, c0, 0. ).xyz, textureLod( ev.p1, c1, 0. ).xyz, f );
}
// Yönlü yayınık ışık (Geomerics eğrisi): yüzeyin baktığı yöndeki ışınım
float evYon( vec3 b, vec3 n ) { float r = min( length( b ), .95 ); if ( r < 1e-4 ) return 1.; float q = .5 + .5 * dot( b, n ) / r, p = 1. + 2. * r, a = ( 1. - r ) / ( 1. + r ); return a + ( 1. - a ) * ( p + 1. ) * pow( max( q, 1e-4 ), p ); }
// Penceresiz mekânlarda (banyolar, hol, merdiven) lambalar gündüz de yanar
float evHep( vec3 p ) { return p.y < 2.9 ? step( p.z, 2.46 ) * step( p.x, 5.45 ) : step( p.z, 3.66 ) * step( 3.1, p.x ) * ( 1.0 - step( 11.33, p.x ) * step( 2.75, p.z ) ); }
// Dış mekân: gökyüzü rengi, gece aydınlatma haritası (zemine vuran lamba ışığı yükseldikçe söner), site gölgesi
vec3 evGok( vec3 d ) { return d.y < 0. ? ev.hor * mix( .55, .25, min( 1., -d.y * 3. ) ) : mix( ev.hor, ev.zen, pow( clamp( d.y * 1.5, 0., 1. ), .6 ) ); }
vec3 evGece( vec3 p, vec3 n ) {
  if ( ev.lamp < .01 ) return vec3( 0. ); vec2 u = vec2( ( ( p.z - 8.03 ) / .0987 + 472. ) / 2100., 1. - ( 1048. - p.x / .0987 ) / 1620. ); if ( u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ) return vec3( 0. );
  float h = max( p.y + ( p.y > -1.2 ? 0. : 4.5 ), 0. ); return textureLod( ev.lm, u, 0. ).rgb * exp( -h * .17 ) * ( .75 - .35 * n.y * step( 1., h ) ) * ev.lamp * 2.6;
}
vec3 evRefl( sampler2D t, vec4 c, float lod ) {
  vec2 u = c.xy / c.w, p = exp2( lod ) * .75 / vec2( textureSize( t, 0 ) );
  return min( vec3( 6.0 ), .25 * ( textureLod( t, u + p * vec2( 1., .4 ), lod ).rgb + textureLod( t, u + p * vec2( -.4, 1. ), lod ).rgb + textureLod( t, u + p * vec2( -1., -.4 ), lod ).rgb + textureLod( t, u + p * vec2( .4, -1. ), lod ).rgb ) );
}
// Köşe gölgesi yarım çözünürlükte hesaplanır, kenarlar taşmasın diye derinliğe göre ağırlıklandırılarak okunur
float evAO( float z, vec3 nn ) {
  if ( ev.aoOn < .01 ) return 1.0;
  ivec2 n = textureSize( ev.ao, 0 ); vec2 st = gl_FragCoord.xy / ev.scr * vec2( n ) - .5, b = floor( st ), f = st - b; float s = 0., w = 0.;
  for ( int i = 0; i < 4; i ++ ) { ivec2 o = ivec2( i & 1, i >> 1 ), q = clamp( ivec2( b ) + o, ivec2( 0 ), n - 1 ); float d = ev.nf.x * ev.nf.y / ( ev.nf.y - texelFetch( ev.aoD, q, 0 ).r * ( ev.nf.y - ev.nf.x ) ); float k = ( .02 + ( o.x == 1 ? f.x : 1. - f.x ) * ( o.y == 1 ? f.y : 1. - f.y ) ) / ( .004 + abs( d - z ) / z ); float v = texelFetch( ev.ao, q, 0 ).r; k *= ( .002 + pow( max( dot( nn, texelFetch( ev.aoN, q, 0 ).xyz * 2. - 1. ), 0. ), 12. ) ) * ( 1.3 - v ); s += k * v; w += k; }
  return mix( 1., ( s + 2. ) / ( w + 2. ), ev.aoOn );
}
#ifdef USE_SHADOWMAP
// Uzaklıkla yumuşayan güneş gölgesi: önce gölgeyi düşüren yüzey aranır, sonra yarı gölge genişliği seçilir
float evSun( sampler2D m, vec4 sc ) {
  vec3 p = sc.xyz / sc.w; p.z -= .0005;
  if ( p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1. ) return 1.0;
  float n = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) + ev.kare * .618034 ), b = 0., k = 0.;
  for ( int i = 0; i < 9; i ++ ) { float a = n + float( i ) * 2.3999632, r = sqrt( ( float( i ) + .5 ) / 9. ) * .12; float d = unpackRGBAToDepth( textureLod( m, p.xy + vec2( cos( a ), sin( a ) ) * r * ev.sh.xy, 0. ) ); if ( d < p.z ) { b += d; k += 1.; } }
  if ( k < .5 ) return 1.0; if ( k > 8.5 ) return 0.0;
  float w = clamp( ( p.z - b / k ) * ev.sh.z * ev.sh.w, .016, .10 ), s = 0.;
  for ( int i = 0; i < 14; i ++ ) { float a = n + float( i ) * 2.3999632, r = sqrt( ( float( i ) + .5 ) / 14. ) * w; s += textureLod( ev.sd, vec3( p.xy + vec2( cos( a ), sin( a ) ) * r * ev.sh.xy, p.z - w * .0012 ), 0. ); }
  return s / 14.;
}
float evSite( vec3 w ) {
  vec3 p = ( ev.sm * vec4( w, 1. ) ).xyz; if ( p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1. ) return 1.; float n = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) + ev.kare * .618034 ), s = 0.;
  for ( int i = 0; i < 6; i ++ ) { float a = n + float( i ) * 2.3999632, r = sqrt( ( float( i ) + .5 ) / 6. ) * .0011; s += textureLod( ev.sd2, vec3( p.xy + vec2( cos( a ), sin( a ) ) * r, p.z - .0008 ), 0. ); } return s / 6.;
}
#endif
` + C.envmap_physical_pars_fragment.replaceAll('envMapColor.rgb *', 'evEnv( envMapColor.rgb ) *');
  C.opaque_fragment += `
#ifdef EV_DIS
  { float fU = length( vViewPosition ); gl_FragColor.rgb = mix( gl_FragColor.rgb, ( ev.hor * .85 + ev.zen * .15 ) * ev.dis, 1. - exp( -max( fU - 130., 0. ) * ev.sis ) ); } // hava perspektifi
#endif
#ifdef EV_GLASS
  if ( cameraPosition.z > 8.1 ) { vec3 gV = normalize( vViewPosition ); float gF = .07 + .93 * pow( 1.0 - abs( dot( normal, gV ) ), 5.0 ); gl_FragColor = mix( gl_FragColor, vec4( evGok( inverseTransformDirection( reflect( -gV, normal ), viewMatrix ) ) * ev.dis, 1. ), min( gF * 1.6, .9 ) ); }
  else if ( ev.glOn > 0.0 ) { float gF = .07 + .93 * pow( 1.0 - abs( dot( normal, normalize( vViewPosition ) ) ), 5.0 ); gl_FragColor = mix( gl_FragColor, vec4( evRefl( ev.gl, ev.glM * vec4( wPos, 1.0 ), 0.0 ), clamp( gF * 2.0, 0.0, .9 ) ), ev.glOn ); }
#endif
`;
})();

// t, saat, güneş yüksekliği, yönü, güneş rengi, şiddeti, pencere ışığı, duvar sekmesi, dış ortam, gökyüzü tepe, ufuk, yıldız, yaprak parlaklığı, pozlama
const SAAT = [
  [0, 8, 27, -20, [1, .86, .66], 8.2, [8.3, 8.3, 8.2], [1.06, .99, .89], [1.5, 1.68, 2.0], [.13, .36, .92], [.80, .98, 1.22], 0, 1, 1.18],
  [.22, 12.5, 48, -34, [1, .95, .88], 7.4, [8.4, 8.6, 8.9], [1.04, 1.0, .93], [1.75, 1.95, 2.3], [.11, .34, .95], [.74, .98, 1.30], 0, 1, 1.14],
  [.40, 17.9, 20, -31, [1, .76, .46], 8.5, [7.0, 6.5, 5.9], [.76, .65, .52], [1.6, 1.55, 1.6], [.24, .42, .78], [1.6, 1.15, .72], 0, .85, 1.1],
  [.50, 19.5, 11.5, -36, [1, .63, .35], 9.4, [5.4, 4.3, 3.5], [.52, .38, .27], [1.05, .9, .95], [.15, .25, .56], [2.0, .86, .28], 0, .5, 1.04],
  [.58, 20.3, 4, -41, [1, .38, .14], 4, [2.1, 1.7, 1.9], [.30, .22, .18], [.56, .47, .60], [.06, .10, .30], [.86, .42, .42], .15, .2, 1.1],
  [.65, 20.9, 1, -43, [1, .3, .1], 0, [.75, .72, 1.1], [.17, .13, .105], [.24, .26, .42], [.028, .045, .15], [.30, .19, .22], .5, .08, 1.14],
  [.80, 22, 0, 0, [.5, .66, 1], .14, [.14, .19, .36], [.115, .088, .068], [.11, .135, .25], [.008, .014, .045], [.045, .052, .09], 1, .03, 1.1],
  [1, 23.5, 0, 0, [.5, .66, 1], .16, [.09, .13, .27], [.10, .076, .058], [.10, .125, .24], [.005, .009, .032], [.028, .034, .065], 1, .02, 1.08],
];
const DURAK = [['Sabah', 0], ['Gün batımı', .5], ['Gece', 1]];
function saatDeger(t) {
  let i = 0; while (i < SAAT.length - 2 && t > SAAT[i + 1][0]) i++; const a = SAAT[i], b = SAAT[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]));
  return a.map((v, j) => Array.isArray(v) ? v.map((q, n) => lerp(q, b[j][n], k)) : lerp(v, b[j], k));
}
const yon = (el, az, o = V3_()) => { el *= PI / 180; az *= PI / 180; return o.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); };
const SKYU = { zen: { value: V3_() }, hor: { value: V3_() }, sunD: { value: V3_(0, 1, 0) }, sunC: { value: V3_() }, moonD: { value: yon(24, 24) }, star: { value: 0 }, ay: { value: 0 }, kz: { value: 1 }, cl: { value: null } };
const skyMat = tex => { SKYU.cl.value = tex; return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: SKYU, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: `
uniform vec3 zen, hor, sunD, sunC, moonD; uniform float star, kz, ay; uniform sampler2D cl; varying vec3 vD;
void main() { vec3 d = normalize( vD ); float h = max( d.y, 0. ); vec3 c = mix( hor, zen, pow( clamp( h * 1.5, 0., 1. ), .6 ) );
  float s = max( dot( d, sunD ), 0. ), k = texture2D( cl, vec2( atan( d.x, d.z ) / 6.2831853 + .5, clamp( h * 1.1, 0., 1. ) ) ).r;
  c = mix( c, hor * 1.12 + sunC * ( .05 + .16 * pow( s, 4. ) ) + zen * .25, k ); c += sunC * ( pow( s, 10. ) * .16 + pow( s, 120. ) * .5 + smoothstep( .9996, .9998, s ) * 6. );
  vec3 g = floor( d * 130. ); float r = fract( sin( dot( g, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ), q = length( fract( d * 130. ) - .5 ); c += star * ( 1. - k ) * step( .9965, r ) * smoothstep( .42, .0, q ) * vec3( .8, .9, 1. ) * smoothstep( .03, .3, h );
  float m = dot( d, moonD ); { vec3 mx = normalize( cross( moonD, vec3( 0., 1., 0. ) ) ), my = cross( mx, moonD ); vec2 mp = vec2( dot( d, mx ), dot( d, my ) ) / .0245; float mr = length( mp ), lek = .5 + .5 * sin( mp.x * 5.1 + 1.3 ) * sin( mp.y * 4.3 - .7 ) + .25 * sin( mp.x * 11. + mp.y * 7. ); vec3 mc = vec3( 1.55, 1.6, 1.68 ) * ( .8 - .22 * lek * smoothstep( 1., .2, mr ) ) * ( 1. - .25 * mr * mr ); c = mix( c, mc, ay * smoothstep( 1.04, .96, mr ) * step( 0., m ) ) + ay * pow( max( m, 0. ), 180. ) * vec3( .06, .075, .11 ) * ( 1. - k * .6 ); } gl_FragColor = vec4( c * kz, 1. ); }` }); };

function initTime() {
  const sun = A.sun, n = 2048, dt = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter; siteGolgeKur();
  sun.shadow.mapSize.set(n, n); sun.shadow.map = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: dt }); EV.sd = dt;
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); A.rf = rt(); A.rg = rt();
  let z = -9; for (const m of A.roleMeshes) if (m.userData.role === 'winGlass') { m.geometry.computeBoundingBox(); z = Math.max(z, m.geometry.boundingBox.max.z); } A.glZ = z;
  for (const d of DOORS) d.rooms = [...new Set([[.5, 0], [-.5, 0], [0, .5], [0, -.5]].map(([x, z]) => roomAt(d.c.x + x, d.level * F2 + 1, d.c.z + z)).filter(Boolean))];
  A.tod = A.todT ?? 0; A.todT = A.tod;
}
// Işık yönüne göre gölge kamerasını evin çevresine sıkıca oturtur (aynı çözünürlükte daha net gölge)
function fitSun(dir) {
  const sun = A.sun, c = sun.shadow.camera, o = new THREE.Object3D(); sun.target.position.set(6.7, 2.9, 5); sun.position.copy(dir).multiplyScalar(20).add(sun.target.position); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  o.matrix.lookAt(sun.position, sun.target.position, o.up); const q = new THREE.Quaternion().setFromRotationMatrix(o.matrix).invert(), b = new THREE.Box3(), v = V3_();
  for (const x of [-.2, 13.6]) for (const y of [-.1, 6]) for (const z of [-.2, 14.4]) if (z < 9 || y < 1) b.expandByPoint(v.set(x, y, z).sub(sun.position).applyQuaternion(q));
  c.left = b.min.x - .1; c.right = b.max.x + .1; c.bottom = b.min.y - .1; c.top = b.max.y + .1; c.near = Math.max(.1, -b.max.z - .5); c.far = -b.min.z + .5; c.updateProjectionMatrix();
  EV.sh.set(1 / (c.right - c.left), 1 / (c.top - c.bottom), c.far - c.near, .024);
}
function applyTime(zorla) {
  const t = A.tod, [, clk, el, az, sc, si, win, wall, out, zen, hor, star, fol, ex] = saatDeger(t), st = STIL, M = A.set.M, moon = t > .65, gece = smooth(.44, .66, t), gun = 1 - smooth(.5, .66, t);
  const L = A.lampT = k => smooth(.425 + k * .05, .60 + k * .05, t), w = st.warm.map(c => Math.pow(c, 1 + gece * .25)), sun = A.sun; A.gece = gece;
  sun.color.setRGB(...sc); sun.intensity = si * (moon ? 1 : st.gunes);
  GI.w[0].set(...win).multiplyScalar(st.gok); GI.w[1].set(...w).multiplyScalar(st.lamba * lerp(.9, 1, gece)); GI.w[2].set(...w).multiplyScalar(st.lamba * L(.5)); const ka = smooth(.55, 1, t); yon(lerp(5, 40, ka), lerp(58, 6, ka), SKYU.moonD.value); SKYU.ay.value = smooth(.5, .62, t); const dir = moon ? SKYU.moonD.value.clone() : yon(Math.max(el, 1), az); isikKaristir(dir, moon ? 0 : sun.intensity * st.sekme, sc);
  EV.outC.set(...out); EV.gk = 1 + .7 * gun; EV.spill.set(w[0], w[1] * .98, w[2] * 1.25).multiplyScalar(gece * .9); EV.lamp = L(.5);
  M.sheer.emissive.setRGB(win[0] / 7, win[1] / 7, win[2] / 7); M.sheer.emissiveIntensity = .15 * EV.dis * lerp(1, .45, gece); M.sheer.opacity = lerp(.34, .24, gece);
  A.S.environmentIntensity = 1; if (zorla) pozUygula(); A.bloom.strength = lerp(.14, .24, gece);
  SKYU.zen.value.set(...zen); SKYU.hor.value.set(...hor); EV.zen.set(...zen); EV.hor.set(...hor); SKYU.star.value = star; SKYU.sunD.value.copy(dir); SKYU.sunC.value.set(sc[0], sc[1], sc[2]).multiplyScalar(moon ? 0 : Math.min(1, si / 4) * 1.6);
  A.bg = [lerp(.78, .030, gece), lerp(.76, .032, gece), lerp(.72, .042, gece)];
  if (zorla || Math.abs((A.shT ?? -9) - t) > .0006) { A.shT = t; fitSun(dir); siteGolge(dir); if (si > .005) A.R.shadowMap.needsUpdate = true; }
  const s = $('#gun'); if (s) { if (!A.surukle) s.value = Math.round(t * 1000); s.setAttribute('aria-valuetext', saatYaz(clk)); s.style.setProperty('--p', t * 100 + '%'); $('#saatyaz').textContent = saatYaz(clk); document.querySelectorAll('[data-vakit]').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.vakit - t) < .04)); }
  document.body.classList.toggle('gece', gece > .6);
}
const saatYaz = c => { const m = Math.round(c * 12) * 5; return String(Math.floor(m / 60)).padStart(2, '0') + '.' + String(m % 60).padStart(2, '0'); };
function stepTime(dt) { // düğmeyle: baştan sona yumuşak eğri, en çok 1,9 sn; sürgüyle: parmağı yakından izler
  if (A.tod === A.todT) { A.zg = null; return; }
  if (A.surukle) { A.zg = null; const d = A.todT - A.tod; A.tod = Math.abs(d) < .0008 ? A.todT : A.tod + d * (1 - Math.exp(-dt * 16)); }
  else { if (A.zg?.b !== A.todT) A.zg = { a: A.tod, b: A.todT, t: 0, sn: .9 + Math.abs(A.todT - A.tod) }; const z = A.zg; z.t = Math.min(1, z.t + Math.min(dt, .05) / z.sn); A.tod = z.t >= 1 ? z.b : lerp(z.a, z.b, z.t * z.t * (3 - 2 * z.t)); }
  applyTime(); A.dirty = 6; if (A.tod === A.todT) { A.dirty = 8; hash(); }
}

// ---------- Görünür odalar: kapalı kapının arkasındaki eşyalar hiç çizilmez ----------
const ALT = ['salon', 'mutfak', 'yemek'];
function reach() {
  const s = new Set(), q = [A.room], add = r => { if (r && !s.has(r)) { s.add(r); q.push(r); } }; if (!A.room) return null; s.add(A.room);
  if (A.room === 'bahce') return new Set(['bahce', 'salon', 'mutfak', 'yemek', 'oda3']); // üst kat odaları bahçeden derinlikli pencere görüntüsüyle (A.yuzUst) görünür
  while (q.length) { const r = q.pop(); if (ALT.includes(r)) { ALT.forEach(add); s.add('hol'); s.add('camasir'); } if (r === 'hol' || r === 'camasir') { add('hol'); add('camasir'); if (A.pos.x > 7.5) ALT.forEach(a => s.add(a)); } for (const d of DOORS) if ((d.t > .001 || d.want) && d.rooms.includes(r)) d.rooms.forEach(add); }
  return s;
}

// ---------- Düzlemsel yansıma: zemin ve gece camları ----------
const vcam = new THREE.PerspectiveCamera(), rPl = new THREE.Plane(), rCl = new THREE.Vector4(), rQ = new THREE.Vector4(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function planar(rt, M, axis, h) {
  const c = A.cam; c.updateMatrixWorld(); const f = c.getWorldDirection(V3_()), u = V3_(0, 1, 0).applyQuaternion(c.quaternion), p = c.position.clone(); p[axis] = 2 * h - p[axis]; f[axis] *= -1; u[axis] *= -1;
  vcam.position.copy(p); vcam.up.copy(u); vcam.lookAt(p.x + f.x, p.y + f.y, p.z + f.z); vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert(); vcam.projectionMatrix.copy(c.projectionMatrix);
  M.copy(BIAS).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  const n = axis === 'y' ? V3_(0, 1, 0) : V3_(0, 0, -1); rPl.setFromNormalAndCoplanarPoint(n, axis === 'y' ? V3_(0, h, 0) : V3_(0, 0, h)).applyMatrix4(vcam.matrixWorldInverse); rCl.set(rPl.normal.x, rPl.normal.y, rPl.normal.z, rPl.constant);
  const e = vcam.projectionMatrix.elements; rQ.set((Math.sign(rCl.x) + e[8]) / e[0], (Math.sign(rCl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); rCl.multiplyScalar(2 / rCl.dot(rQ)); e[2] = rCl.x; e[6] = rCl.y; e[10] = rCl.z + 1 - .003; e[14] = rCl.w; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
  A.R.setRenderTarget(rt); A.R.clear(); A.R.render(A.S, vcam); A.R.setRenderTarget(null);
}
function reflections(set) {
  const on = A.hq !== false && A.mode === 'walk' && A.room !== 'bahce'; if (!on) { EV.reflOn = EV.glOn = 0; EV.refl = EV.gl = BOS; return; }
  const hi = A.pos.y > 3.6, yy = hi ? F2 : 0, d = A.cam.getWorldDirection(V3_()), cam = A.mode === 'walk' && A.gece > .02 && d.z > -.55; A.fr = (A.fr ?? 0) + 1;
  const doF = !cam || A.fr % 2 === 0 || A.yeniYans, doG = cam && (A.fr % 2 === 1 || A.yeniYans); A.yeniYans = false;
  const sv = A.site.visible; A.site.visible = false; const mv = set.mir.map(m => { const v = m.r.visible; m.r.visible = false; return v; }); EV.reflOn = EV.glOn = EV.aoOn = 0; EV.refl = EV.gl = BOS; EV.ucuz = 1;
  if (doF) planar(A.rf, EV.reflM, 'y', yy); if (doG) planar(A.rg, EV.glM, 'z', A.glZ);
  set.mir.forEach((m, i) => { m.r.visible = mv[i]; }); A.site.visible = sv; EV.ucuz = 0; EV.refl = A.rf.texture; EV.gl = cam ? A.rg.texture : BOS; EV.reflY = yy; EV.reflOn = 1; EV.glOn = cam ? smooth(0, .6, A.gece) : 0;
}

// ---------- Görüntü durunca kareleri biriktirerek pürüzsüzleştirme ----------
const BIRIK = 20, hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const ACC = { enabled: false, needsSwap: true, renderToScreen: false, n: 0, imza: '', dispose() {}, setSize(w, h) { this.a?.dispose(); this.b?.dispose(); const t = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = t(); this.b = t(); this.n = 0; this.imza = ''; },
  render(r, wb, rb) {
    this.q ??= (() => { const m = new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'uniform sampler2D a, b; uniform float k; varying vec2 u; void main(){ vec4 n = texture2D( b, u ); gl_FragColor = k >= 1. ? n : mix( texture2D( a, u ), n, k ); }' }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); o.frustumCulled = false; s.add(o); return { m, s, c: new THREE.Camera() }; })();
    const { m, s, c } = this.q, U = m.uniforms; U.a.value = this.a.texture; U.b.value = rb.texture; U.k.value = 1 / this.n; r.setRenderTarget(this.b); r.render(s, c); [this.a, this.b] = [this.b, this.a]; U.b.value = this.a.texture; U.k.value = 1; r.setRenderTarget(wb); r.render(s, c);
  } };
function biriktir() { // her karede çağrılır; görüntüyü değiştiren hiçbir şey yoksa birikimi sürdürür
  const c = A.cam, im = [c.position.x, c.position.y, c.position.z, ...c.quaternion.toArray(), c.fov, A.tod, A.ayr ?? 0, A.mode, A.floor, A.hq, A.rk, EV.zaman, ...DOORS.map(d => d.t)].map(v => typeof v === 'number' ? v.toFixed(5) : v).join();
  if (im !== ACC.imza || A.R.shadowMap.needsUpdate) { ACC.imza = im; ACC.n = 0; } else ACC.n++;
  const n = ACC.n, d = EV.scr; ACC.enabled = n > 0; EV.kare = n; if (n > 0) c.setViewOffset(d.x, d.y, hal(n, 2) - .5, hal(n, 3) - .5, d.x, d.y); else if (c.view) c.clearViewOffset();
  if (n < BIRIK) A.dirty = Math.max(A.dirty, 1); else A.dirty = 0;
}
