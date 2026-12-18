// ---------- Günün saati: güneş, gökyüzü, lambalar, yumuşak gölge ve yansıma ----------
// Bütün gölgelendiriciler tek bir ortak değer kümesini (EV) okur; kaydırıcı hareket ederken hiçbir malzeme yeniden derlenmez.
const V3_ = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BOS = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BOS.needsUpdate = true;
const EV = { p0: BOS, p1: BOS, dis: 1, ek: 1, outC: V3_(), spill: V3_(), lamp: 0, reflY: 0, reflOn: 0, glOn: 0, sh: new THREE.Vector4(), reflM: new THREE.Matrix4(), glM: new THREE.Matrix4(), refl: BOS, gl: BOS, sd: null, ucuz: 0, aoOn: 0, scr: new THREE.Vector2(1, 1), ao: BOS, aoD: BOS, aoN: BOS, kare: 0, lm: BOS, sd2: null, sm: new THREE.Matrix4(), zen: V3_(), hor: V3_(), nf: new THREE.Vector2(.05, 120), sis: .0002, zaman: 0, gk: 1, pm: BOS, pk: 0, ren: BOS, icp: 1, pj: new THREE.Vector2(1, 1) };
for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.ev = { value: EV };

(function patchTime() {
  const C = THREE.ShaderChunk;
  C.envmap_physical_pars_fragment = `
struct Ev { sampler2D p0; sampler2D p1; float dis; float ek; vec3 outC; vec3 spill; float lamp; float reflY; float reflOn; float glOn; vec4 sh; mat4 reflM; mat4 glM; sampler2D refl; sampler2D gl; sampler2DShadow sd; float ucuz; float aoOn; vec2 scr; sampler2D ao; sampler2D aoD; sampler2D aoN; float kare; sampler2D lm; sampler2DShadow sd2; mat4 sm; vec3 zen; vec3 hor; vec2 nf; float sis; float zaman; float gk; float pk; sampler2D ren; vec2 pj; float icp; };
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
// Kuytu: kuşbakışı yükseklik haritasından gökyüzünün ne kadarının örtüldüğü; saçak altı, duvar dibi ve çalı araları yumuşakça koyulaşır
float evKuytu( vec3 p ) {
#ifdef EV_IC
  return 1.;
#else
  vec2 u = vec2( ( ( p.z - 8.03 ) / .0987 + 472. ) / 2100., 1. - ( 1048. - p.x / .0987 ) / 1620. ); if ( u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ) return 1.; float h = textureLod( ev.lm, u, 0. ).a * 15. - 7.; h = clamp( ( h - p.y - .2 ) / 2.8, 0., 1. ); return 1. - .62 * h * ( 1.4 - .4 * h );
#endif
}
vec3 evGece( vec3 p, vec3 n ) {
#ifdef EV_IC
  return vec3( 0. );
#else
  if ( ev.lamp < .01 ) return vec3( 0. ); vec2 u = vec2( ( ( p.z - 8.03 ) / .0987 + 472. ) / 2100., 1. - ( 1048. - p.x / .0987 ) / 1620. ); if ( u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ) return vec3( 0. );
  float h = max( p.y + ( p.y > -1.2 ? 0. : 4.5 ), 0. ); return textureLod( ev.lm, u, 0. ).rgb * exp( -h * .17 ) * ( .75 - .35 * n.y * step( 1., h ) ) * ev.lamp * 4.6;
#endif
}
vec3 evRefl( sampler2D t, vec4 c, float lod ) {
  vec2 u = c.xy / c.w, p = exp2( lod ) * .75 / vec2( textureSize( t, 0 ) );
  return min( vec3( 6.0 ), .25 * ( textureLod( t, u + p * vec2( 1., .4 ), lod ).rgb + textureLod( t, u + p * vec2( -.4, 1. ), lod ).rgb + textureLod( t, u + p * vec2( -1., -.4 ), lod ).rgb + textureLod( t, u + p * vec2( .4, -1. ), lod ).rgb ) );
}
// Köşe gölgesi yarım çözünürlükte hesaplanır, kenarlar taşmasın diye derinliğe göre ağırlıklandırılarak okunur
vec2 evAO( float z, vec3 nn ) {
  if ( ev.aoOn < .01 ) return vec2( 1. );
  ivec2 n = textureSize( ev.ao, 0 ); vec2 st = gl_FragCoord.xy / ev.scr * vec2( n ) - .5, b = floor( st ), f = st - b; float s = 0., w = 0., t = 0.;
  for ( int i = 0; i < 4; i ++ ) { ivec2 o = ivec2( i & 1, i >> 1 ), q = clamp( ivec2( b ) + o, ivec2( 0 ), n - 1 ); float d = ev.nf.x * ev.nf.y / ( ev.nf.y - texelFetch( ev.aoD, q, 0 ).r * ( ev.nf.y - ev.nf.x ) ); float k = ( .02 + ( o.x == 1 ? f.x : 1. - f.x ) * ( o.y == 1 ? f.y : 1. - f.y ) ) / ( .004 + abs( d - z ) / z ); vec2 vk = texelFetch( ev.ao, q, 0 ).rg; float v = vk.r; k *= ( .002 + pow( max( dot( nn, texelFetch( ev.aoN, q, 0 ).xyz * 2. - 1. ), 0. ), 12. ) ) * ( 1.3 - v ); s += k * v; t += k * vk.g; w += k; }
  return mix( vec2( 1. ), ( vec2( s, t ) + 1. ) / ( w + 1. ), ev.aoOn * vec2( .88, .95 ) );
}
#if defined( OPAQUE ) && defined( EV_IC ) && ! defined( EV_FLOOR )
// Parlak yüzeylerde odanın kendisi yansır: ışın yarım çözünürlüklü derinlikte izlenir, renk bir önceki kareden okunur
vec4 evEkran( vec3 p, vec3 r, float pr ) {
  float t = .03, j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) + ev.kare * .618034 ), a = 0., dt = 0.; vec2 u = vec2( 0. );
  for ( int i = 0; i < 16; i ++ ) { dt = ( .05 + t * .3 ) * ( i == 0 ? .3 + j : 1. ); t += dt; vec3 q = p + r * t; if ( q.z > -.06 ) break; u = .5 + .5 * q.xy * ev.pj / -q.z; if ( u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ) break;
    float d = ev.nf.x * ev.nf.y / ( ev.nf.y - textureLod( ev.aoD, u, 0. ).r * ( ev.nf.y - ev.nf.x ) ), z = -q.z - d; if ( z > 0. && z < .08 + dt * 1.4 ) { float a0 = t - dt, a1 = t; for ( int k = 0; k < 4; k ++ ) { float m = .5 * ( a0 + a1 ); q = p + r * m; u = .5 + .5 * q.xy * ev.pj / -q.z; d = ev.nf.x * ev.nf.y / ( ev.nf.y - textureLod( ev.aoD, u, 0. ).r * ( ev.nf.y - ev.nf.x ) ); if ( -q.z > d ) a1 = m; else a0 = m; } a = 1.; break; } }
  if ( a < .5 ) return vec4( 0. ); vec2 k = smoothstep( vec2( 0. ), vec2( .08 ), u ) * smoothstep( vec2( 0. ), vec2( .08 ), 1. - u ); return vec4( min( textureLod( ev.ren, u, clamp( pr * t * 5., 0., 6. ) ).rgb, vec3( 5. ) ), k.x * k.y );
}
#endif
#ifdef USE_SHADOWMAP
// Uzaklıkla yumuşayan güneş gölgesi: önce gölgeyi düşüren yüzey aranır, sonra yarı gölge genişliği seçilir
float evSun( sampler2D m, vec4 sc ) {
  vec3 p = sc.xyz / sc.w; p.z -= .0005;
  if ( p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1. ) return 1.0;
  float n = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) + ev.kare * .618034 ), b = 0., k = 0.;
  for ( int i = 0; i < 6; i ++ ) { float a = n + float( i ) * 2.3999632, r = sqrt( ( float( i ) + .5 ) / 6. ) * .12; float d = unpackRGBAToDepth( textureLod( m, p.xy + vec2( cos( a ), sin( a ) ) * r * ev.sh.xy, 0. ) ); if ( d < p.z ) { b += d; k += 1.; } }
  if ( k < .5 ) return 1.0; if ( k > 5.5 ) return 0.0;
  float w = clamp( ( p.z - b / k ) * ev.sh.z * ev.sh.w, .016, .10 ), s = 0.;
  for ( int i = 0; i < 9; i ++ ) { float a = n + float( i ) * 2.3999632, r = sqrt( ( float( i ) + .5 ) / 9. ) * w; s += textureLod( ev.sd, vec3( p.xy + vec2( cos( a ), sin( a ) ) * r * ev.sh.xy, p.z - w * .0012 ), 0. ); }
  return s / 9.;
}
float evSite( vec3 w ) {
#ifdef EV_IC
  return 1.;
#else
  vec3 p = ( ev.sm * vec4( w, 1. ) ).xyz; if ( p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1. ) return 1.; float n = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) + ev.kare * .618034 ), s = 0.;
  for ( int i = 0; i < 4; i ++ ) { float a = n + float( i ) * 2.3999632, r = sqrt( ( float( i ) + .5 ) / 4. ) * .0011; s += textureLod( ev.sd2, vec3( p.xy + vec2( cos( a ), sin( a ) ) * r, p.z - .0008 ), 0. ); } return s / 4.;
#endif
}
#endif
` + C.envmap_physical_pars_fragment.replaceAll('envMapColor.rgb *', 'evEnv( envMapColor.rgb ) *');
  C.lights_physical_fragment += `
#ifdef EV_DIS
  { float mt = smoothstep( .7, .85, material.roughness ); material.specularF90 = mix( 1., .05, mt ); material.specularColor *= mix( 1., .35, mt ); } /* çim, yaprak ve taş alçak güneşte cam gibi parlamaz */
#endif
`;
  C.opaque_fragment += `
  if ( any( equal( floatBitsToUint( gl_FragColor.rgb ) & 0x7f800000u, uvec3( 0x7f800000u ) ) ) ) gl_FragColor.rgb = vec3( 0. ); // geçersiz piksel yayılmasın
#ifdef EV_DIS
  if ( ev.pk > .001 ) { vec3 pw = cameraPosition - ( vec4( vViewPosition, 0. ) * viewMatrix ).xyz; vec2 pu = vec2( ( pw.z - 8.03 ) / .0987 - 8., 658. - pw.x / .0987 ) / vec2( 1440., 850. ); if ( pu.x > 0. && pu.x < 1. && pu.y > 0. && pu.y < 1. ) { vec2 pm = textureLod( ev.gl, pu, 0. ).rg; float ph = pw.y + ( pw.y > -1.2 ? 0. : 4.5 ); pm *= ev.pk * ( 1. - smoothstep( 5., 9., ph ) ); gl_FragColor.rgb += gl_FragColor.rgb * pm.r * .85 + vec3( 1., .90, .74 ) * ( pm.r * .035 + pm.g * .85 * ( 1. - smoothstep( .25, .7, ph ) ) ) * ev.dis * mix( 1., .35, ev.lamp ); } } // üzerine gelinen yer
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
  [-.25, 7.2, 7.5, 4, [1, .64, .38], 7.2, [5.0, 4.4, 4.2], [.58, .46, .38], [1.02, .94, 1.12], [.070, .150, .40], [1.34, .80, .50], .02, .55, 1.22],
  [-.12, 7.8, 15, -9, [1, .75, .52], 7.0, [6.9, 6.5, 6.2], [.84, .74, .62], [1.10, 1.15, 1.40], [.075, .17, .42], [.92, .74, .64], 0, .8, 1.14],
  [0, 8.8, 27, -20, [1, .89, .73], 8.2, [8.3, 8.3, 8.2], [1.06, .99, .89], [1.35, 1.48, 1.70], [.085, .205, .46], [.62, .78, .92], 0, 1, 1.16],
  [.22, 12.9, 48, -34, [1, .95, .88], 7.4, [8.4, 8.6, 8.9], [1.04, 1.0, .93], [1.55, 1.70, 1.95], [.075, .20, .48], [.58, .77, .95], 0, 1, 1.12],
  [.40, 17.3, 20, -31, [1, .76, .46], 8.5, [7.0, 6.5, 5.9], [.76, .65, .52], [1.25, 1.25, 1.40], [.085, .17, .40], [.98, .74, .56], 0, .85, 1.08],
  [.50, 18.25, 11.5, -36, [1, .61, .36], 7.0, [5.4, 4.3, 3.5], [.52, .38, .27], [.92, .86, 1.06], [.038, .085, .30], [.94, .50, .34], 0, .5, 1.04],
  [.58, 18.85, 4, -41, [1, .58, .40], 2.7, [2.1, 1.7, 1.9], [.30, .22, .18], [.76, .82, 1.06], [.022, .062, .25], [.56, .29, .27], .08, .2, 1.1],
  [.65, 19.3, 1, -43, [1, .3, .1], 0, [.75, .72, 1.1], [.17, .13, .105], [.98, 1.16, 1.40], [.006, .052, .22], [.20, .13, .17], .25, .10, 1.26],
  [.80, 20.8, 0, 0, [.5, .66, 1], .24, [.19, .25, .42], [.115, .088, .068], [.88, 1.08, 1.30], [.008, .034, .098], [.115, .094, .128], .7, .05, 1.24],
  [1, 23, 0, 0, [.5, .66, 1], .30, [.12, .17, .33], [.10, .076, .058], [.76, .95, 1.17], [.007, .024, .060], [.054, .070, .104], .9, .04, 1.20],
];
const DURAK = [['Gün doğumu', -.25, 'Doğuş'], ['Sabah', 0, 'Sabah'], ['Gün batımı', .5, 'Batış'], ['Gece', 1, 'Gece']];
// Güneşin gerçek yeri: 37,79° K, 29,00° D, eylül ortası, Türkiye saati. Planda yukarısı kuzeydir: dünyada +x kuzey, +z doğu
function gunesYeri(saat) { // [yükseklik, yön]; yön doğudan kuzeye doğru ölçülür: 0 doğu, -90 güney, -180 batı
  const D = PI / 180, f = 37.79 * D, d = 4 * D, H = (saat - 13.02) * 15 * D, el = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H)), dogu = -Math.cos(d) * Math.sin(H), kuzey = Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.cos(H) * Math.sin(f); return [el / D, Math.atan2(kuzey, dogu) / D];
}
function saatDeger(t) {
  let i = 0; while (i < SAAT.length - 2 && t > SAAT[i + 1][0]) i++; const a = SAAT[i], b = SAAT[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]));
  const o = a.map((v, j) => Array.isArray(v) ? v.map((q, n) => lerp(q, b[j][n], k)) : lerp(v, b[j], k)); [o[2], o[3]] = gunesYeri(o[1]); return o;
}
const yon = (el, az, o = V3_()) => { el *= PI / 180; az *= PI / 180; return o.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); };
const SKYU = { zen: { value: V3_() }, hor: { value: V3_() }, sunD: { value: V3_(0, 1, 0) }, sunC: { value: V3_() }, moonD: { value: yon(24, 24) }, star: { value: 0 }, ay: { value: 0 }, bu: { value: 1 }, kz: { value: 1 }, cl: { value: null }, zm: { value: 0 }, oda: { value: new THREE.Vector4() }, odaY: { value: 0 }, odaC: { value: V3_() } };
const skyMat = tex => { SKYU.cl.value = tex; SKYU.zm = A.zamanU; return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: SKYU, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ); gl_Position.z = gl_Position.w * .9999999; /* gök hep en arkada, kamerayla birlikte */ }', fragmentShader: `
uniform vec3 zen, hor, sunD, sunC, moonD; uniform float star, kz, ay, bu; uniform sampler2D cl; uniform vec4 oda; uniform float odaY, zm; uniform vec3 odaC; varying vec3 vD;
float es; /* bulut eşiği: geniş ölçekte değişir, göğün bir yanı açık bir yanı kümeli olur */
float yog( vec2 p ) { float a = texture2D( cl, p ).r, b = texture2D( cl, p * 3.17 + .37 ).g, c = texture2D( cl, p * 9.7 + vec2( .13, .71 ) ).g; return clamp( ( a * .62 + b * .27 + c * .15 - es ) * 3.6, 0., 1.5 ); }
float yoa( vec2 p ) { return clamp( ( texture2D( cl, p ).r * .62 + texture2D( cl, p * 3.17 + .37 ).g * .27 + .06 - es ) * 3.6, 0., 1.5 ); } /* gölge örnekleri: ince ayrıntı gerekmez, iki okuma yeter */
void main() { vec3 d = normalize( vD ); if ( oda.y > oda.x && d.y > 0. ) { vec2 q = cameraPosition.xz + d.xz * ( odaY - cameraPosition.y ) / d.y; if ( q.x < oda.x || q.x > oda.y || q.y < oda.z || q.y > oda.w ) { gl_FragColor = vec4( odaC, 1. ); return; } } /* zemin yansımasında duvarın altından gök sızmaz */ float h = max( d.y, 0. ); float s = max( dot( d, sunD ), 0. ), k = 0., al = ( 1. - smoothstep( .12, .45, sunD.y ) ) * step( .02, sunC.r ), al2 = 1. - bu, ya = .5 + .5 * dot( normalize( d.xz + 1e-5 ), normalize( sunD.xz + 1e-5 ) ); vec3 c = mix( hor * mix( 1., .62 + .75 * ya, al ), zen, 1. - exp( -h * mix( 4.6, 13., al2 ) ) ); /* alçak güneşte ufkun güneşe bakan yanı altın, karşısı gül rengi */
  c *= 1. - .16 * bu * smoothstep( .25, 1., h ); c = mix( c, hor * .92 + sunC * ( .05 + .10 * ya ), exp( -h * 15. ) * .42 * bu ); /* tepede koyulaşan mavi, ufukta sütlü pus */
  if ( d.y > .008 ) { // kümülüs: güneşe doğru örneklenen yoğunluk kendi gölgesini ve ışıyan kenarını verir; üstte ince tüy bulut
    vec2 p = d.xz / ( h + .16 ) * .21 + vec2( .0011, .0005 ) * zm, g = sunD.xz / ( sunD.y + .25 ) * .016; es = mix( .67, .52, smoothstep( .34, .64, texture2D( cl, p * .27 + .57 ).r ) ); float y = yog( p ), sis_ = smoothstep( .012, .16, h );
    if ( y > .003 ) { float o = y * .9; for ( int i = 1; i < 4; i ++ ) o += yoa( p + g * float( i ) * 1.25 ) * 1.2; float T = exp( -o * .62 ); vec3 ay_ = hor * .46 + sunC * .66, go = mix( zen, hor, .62 ) * .66 + sunC * .05, r = mix( go, ay_, T ) + sunC * pow( s, 18. ) * ( 1. - y ) * 1.1; k = ( 1. - exp( -y * y * 8. - y * .9 ) ) * sis_ * ( .16 + .72 * bu ); c = mix( c, mix( hor * 1.02, r, smoothstep( .03, .30, h ) ), k ); }
    float tu = smoothstep( .44, .82, texture2D( cl, vec2( p.x * .42 + p.y * .2, p.y * 1.5 - p.x * .3 ) + .21 ).g ) * ( .07 + .15 * bu ) * sis_ * ( 1. - k ); c = mix( c, hor * .85 + sunC * ( .18 + .3 * pow( s, 6. ) ), tu ); }
  c += sunC * ( al * pow( s, 4. ) * .22 * ( 1. - smoothstep( .0, .7, h ) ) * vec3( 1., .82, .55 ) + pow( s, 8. ) * .10 + pow( s, 48. ) * .16 + pow( s, 400. ) * .7 + smoothstep( .99985, .99992, s ) * 8. * ( 1. - .85 * k ) ); /* geniş pus halesi, dar parıltı, küçük güneş diski; bulut önünü örter */
  vec3 g = floor( d * 130. ); float r = fract( sin( dot( g, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ), q = length( fract( d * 130. ) - .5 ); float sr = fract( r * 7919. ); c += star * ( 1. - k ) * step( .9945, r ) * smoothstep( .40, .0, q ) * ( .25 + 1.5 * sr * sr * sr ) * mix( vec3( 1., .86, .70 ), vec3( .72, .85, 1. ), fract( sr * 13. ) ) * smoothstep( .03, .3, h ); /* her yıldızın parlaklığı ve rengi ayrı */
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
  const t = A.tod, [, clk, el, az, sc, si, win, wall, out, zen, hor, star, fol, ex] = saatDeger(t), st = STIL, M = A.set.M, moon = t > .65, gece = smooth(.44, .66, t), gun = 1 - smooth(.5, .66, t), safak = smooth(-.15, -.25, t);
  const L = A.lampT = k => smooth(.425 + k * .05, .60 + k * .05, t), w = st.warm.map(c => Math.pow(c, 1 + gece * .25)), sun = A.sun; A.gece = gece;
  sun.color.setRGB(...sc); sun.intensity = si * (moon ? 1 : st.gunes);
  GI.w[0].set(...win).multiplyScalar(st.gok); GI.w[1].set(...w.map((c, i) => lerp([1, .94, .88][i], c, gece))).multiplyScalar(st.lamba * lerp(1.15, 1, gece)); /* penceresiz mekân gündüz gün ışığı rengindedir: iki katın duvarı aynı görünür */ GI.w[2].set(...w).multiplyScalar(st.lamba * Math.max(L(.5), STIL.gunLamba)); /* küçük lambalar gündüz de yanar, pencere ışığı kısılır: ev loş ve sıcak */ GI.wr ??= GI.w.map(v => v.clone()); GI.wr.forEach((v, i) => v.copy(GI.w[i])); GI.wr[2].set(...w).multiplyScalar(st.lamba * L(.5)); GI.w[0].multiplyScalar(lerp(STIL.gunIc, 1, gece)); const ka = smooth(.55, 1, t); yon(lerp(5, 40, ka), lerp(8, -38, ka), SKYU.moonD.value); SKYU.ay.value = smooth(.5, .62, t); const dir = moon ? SKYU.moonD.value.clone() : yon(Math.max(el, 1), az); if (zorla || t === A.todT || A.mode === 'walk' || (A.ikN = (A.ikN ?? 0) + 1) % 3 === 0) isikKaristir(dir, moon ? 0 : sun.intensity * st.sekme * lerp(STIL.gunIc * 1.15, 1, gece), sc);
  EV.outC.set(...out); EV.gk = 1 + .7 * gun; EV.spill.set(w[0], w[1] * .98, w[2] * 1.25).multiplyScalar(gece * 1.25); EV.lamp = Math.max(L(.5), safak * .5); /* gün doğarken bahçe ışıkları henüz yanıktır */
  M.sheer.emissive.setRGB(win[0] / 7, win[1] / 7, win[2] / 7); A.tulE = M.sheer.emissiveIntensity = .15 * EV.dis * lerp(1, .45, gece); M.sheer.opacity = lerp(.34, .24, gece);
  A.S.environmentIntensity = 1; if (zorla) pozUygula(); A.bloom.strength = lerp(.14, .24, gece);
  SKYU.zen.value.set(...zen); SKYU.hor.value.set(...hor); EV.zen.set(...zen); EV.hor.set(...hor); SKYU.star.value = star; SKYU.bu.value = Math.min(1 - smooth(.34, .56, t), 1 - .85 * smooth(-.08, -.25, t)); SKYU.sunD.value.copy(dir); SKYU.sunC.value.set(sc[0], sc[1], sc[2]).multiplyScalar(moon ? 0 : Math.min(1, si / 4) * 1.6);
  A.bg = [lerp(.78, .030, gece), lerp(.76, .032, gece), lerp(.72, .042, gece)];
  if (zorla || Math.abs((A.shT ?? -9) - t) > .0004 || t === A.todT && A.shT !== t) { /* son adım ne kadar küçük olursa olsun atlanmaz: güneş tam yerine oturur */ A.shT = t; const son = zorla || t === A.todT, sira = A.zayif && A.mode === 'walk' && !son ? (A.shN = (A.shN ?? 0) + 1) % 2 : 2; /* zayıf ekran kartında ev ve bahçe gölgesi birer kare arayla yenilenir */ fitSun(dir); /* ışığın yönü her adımda, her görünümde ilerler */ if ((son || (A.mode !== 'site' ? sira : !A.zayif || (A.shE = (A.shE ?? 0) + 1) % 3 === 0)) && si > .005) A.R.shadowMap.needsUpdate = true; if (sira !== 1) siteGolge(dir); }
  const s = $('#gun'); if (s) { if (!A.surukle) s.value = Math.round(t * 1000); s.setAttribute('aria-valuetext', saatYaz(clk)); s.style.setProperty('--p', (t - SAAT[0][0]) / (1 - SAAT[0][0]) * 100 + '%'); $('#saatyaz').textContent = saatYaz(clk); document.querySelectorAll('[data-vakit]').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.vakit - t) < .04)); }
  document.body.classList.toggle('gece', gece > .6);
}
const saatYaz = c => { const m = Math.round(c * 12) * 5; return String(Math.floor(m / 60)).padStart(2, '0') + '.' + String(m % 60).padStart(2, '0'); };
function stepTime(dt) { // düğmeyle: baştan sona yumuşak eğri, en çok 1,9 sn; sürgüyle: parmağı yakından izler
  if (A.tod === A.todT) { A.zg = null; return; }
  if (A.surukle) { A.zg = null; const d = A.todT - A.tod; A.tod = Math.abs(d) < .0008 ? A.todT : A.tod + d * (1 - Math.exp(-dt * 16)); }
  else { if (A.zg?.b !== A.todT) A.zg = { a: A.tod, b: A.todT, t: 0, sn: 1.1 + Math.abs(A.todT - A.tod) * 1.1 }; const z = A.zg; z.t = Math.min(1, z.t + Math.min(dt, .05) / z.sn); A.tod = z.t >= 1 ? z.b : lerp(z.a, z.b, z.t * z.t * (3 - 2 * z.t)); }
  applyTime(); A.dirty = 6; if (A.tod === A.todT) { A.dirty = 8; }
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
const RENK_ = new THREE.Color(), vcam = new THREE.PerspectiveCamera(), rPl = new THREE.Plane(), rCl = new THREE.Vector4(), rQ = new THREE.Vector4(), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function planar(rt, M, axis, h) {
  const c = A.cam; c.updateMatrixWorld(); const f = c.getWorldDirection(V3_()), u = V3_(0, 1, 0).applyQuaternion(c.quaternion), p = c.position.clone(); p[axis] = 2 * h - p[axis]; f[axis] *= -1; u[axis] *= -1;
  vcam.position.copy(p); vcam.up.copy(u); vcam.lookAt(p.x + f.x, p.y + f.y, p.z + f.z); vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert(); vcam.projectionMatrix.copy(c.projectionMatrix);
  M.copy(BIAS).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
  const n = axis === 'y' ? V3_(0, 1, 0) : V3_(0, 0, -1); rPl.setFromNormalAndCoplanarPoint(n, axis === 'y' ? V3_(0, h, 0) : V3_(0, 0, h)).applyMatrix4(vcam.matrixWorldInverse); rCl.set(rPl.normal.x, rPl.normal.y, rPl.normal.z, rPl.constant);
  const e = vcam.projectionMatrix.elements; rQ.set((Math.sign(rCl.x) + e[8]) / e[0], (Math.sign(rCl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); rCl.multiplyScalar(2 / rCl.dot(rQ)); e[2] = rCl.x; e[6] = rCl.y; e[10] = rCl.z + 1 - .003; e[14] = rCl.w; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
  A.R.getClearColor(RENK_); A.R.setClearColor('#8d857b'); const giz = (A.yansimaz ??= A.roleMeshes.filter(m => /^(emStair|isima)$/.test(m.userData.role))).filter(m => m.visible); giz.forEach(m => { m.visible = false; }); /* basamak ledi zeminde parça parça lekelenmesin */ A.R.setRenderTarget(rt); A.R.clear(); A.R.render(A.S, vcam); giz.forEach(m => { m.visible = true; }); A.R.setRenderTarget(null); A.R.setClearColor(RENK_); /* duvar dibinde gök rengi çizgi kalmaz */
}
const KUTU_ = r => { const k = ODA.find(q => q[0] === (r === 'mutfak' || r === 'yemek' ? 'salon' : r === 'camasir' ? 'hol' : r)); return k ? k.slice(2, 6) : null; };
function reflections(set) {
  const on = A.hq !== false && A.mode === 'walk' && A.room !== 'bahce'; if (!on) { EV.reflOn = EV.glOn = 0; EV.refl = BOS; EV.gl = EV.pm; /* sitede aynı doku yuvasını seçim haritası kullanır */ return; }
  const hi = A.pos.y > 3.6, yy = hi ? F2 : 0, d = A.cam.getWorldDirection(V3_()), cam = A.mode === 'walk' && A.gece > .02 && d.z > -.55; A.fr = (A.fr ?? 0) + 1;
  const doF = A.fr % 3 === 0 || A.yeniYans, doG = cam && (A.fr % 3 === 1 || A.yeniYans); A.yeniYans = false;
  const sv = A.site.visible; A.site.visible = false; const bv = A.bahce.visible; A.bahce.visible = false; const mv = set.mir.map(m => { const v = m.r.visible; m.r.visible = false; return v; }); EV.reflOn = EV.glOn = EV.aoOn = 0; EV.refl = EV.gl = BOS; EV.ucuz = 1;
  if (doF) { const o = KUTU_(A.room); if (o) SKYU.oda.value.set(...o); SKYU.odaY.value = yy; SKYU.odaC.value.set(.34, .32, .29).multiplyScalar(lerp(1, .15, A.gece)); planar(A.rf, EV.reflM, 'y', yy); SKYU.oda.value.set(0, 0, 0, 0); } if (doG) planar(A.rg, EV.glM, 'z', A.glZ);
  set.mir.forEach((m, i) => { m.r.visible = mv[i]; }); A.site.visible = sv; A.bahce.visible = bv; EV.ucuz = 0; EV.refl = A.rf.texture; EV.gl = cam ? A.rg.texture : BOS; EV.reflY = yy; EV.reflOn = 1; EV.glOn = cam ? smooth(0, .6, A.gece) : 0;
}

// ---------- Görüntü durunca kareleri biriktirerek pürüzsüzleştirme ----------
const BIRIK = 24, hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const ACC = { enabled: false, needsSwap: true, renderToScreen: false, n: 0, f: 0, ta: false, sil: true, imza: '', vp: new THREE.Matrix4(), ev: new THREE.Matrix4(), on: new THREE.Matrix4(), dispose() {}, setSize(w, h) { this.a?.dispose(); this.b?.dispose(); const t = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = t(); this.b = t(); this.n = 0; this.imza = ''; this.sil = true; },
  kur() {
    const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', m = (un, f) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f }));
    this.q = m({ a: { value: null }, b: { value: null }, k: { value: 1 } }, 'uniform sampler2D a, b; uniform float k; void main(){ vec4 n = texture2D( b, u ); gl_FragColor = k >= 1. ? n : mix( texture2D( a, u ), n, k ); }');
    // Hareket ederken de çalışan yumuşatma: önceki kare derinlikle bugünkü yerine taşınır, komşu piksellerin renk aralığına sığdırılır ve yeni kareyle karıştırılır
    this.t = m({ a: { value: null }, b: { value: null }, d: { value: null }, M: { value: new THREE.Matrix4() }, k: { value: 1 }, s: { value: 1 }, x: { value: 1 }, p: { value: new THREE.Vector2() } }, `uniform sampler2D a, b, d; uniform mat4 M; uniform float k, s, x; uniform vec2 p;
vec3 T( vec3 c ) { return any( equal( floatBitsToUint( c ) & 0x7f800000u, uvec3( 0x7f800000u ) ) ) ? vec3( 0. ) : c; } /* tek bozuk piksel birikip yayılmasın */
vec3 I( vec3 c ) { c = max( T( c ), vec3( 0. ) ) * x; c /= 1. + max( c.r, max( c.g, c.b ) ); return vec3( dot( c, vec3( .25, .5, .25 ) ), .5 * ( c.r - c.b ), dot( c, vec3( -.25, .5, -.25 ) ) ); }
vec3 O( vec3 y ) { vec3 c = max( vec3( y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z ), vec3( 0. ) ); return c / max( 1. - max( c.r, max( c.g, c.b ) ), 1e-3 ) / x; }
vec3 G( vec2 v ) { vec2 q = v / p, c = floor( q - .5 ) + .5, f = q - c, w0 = f * ( -.5 + f * ( 1. - .5 * f ) ), w1 = 1. + f * f * ( -2.5 + 1.5 * f ), w2 = f * ( .5 + f * ( 2. - 1.5 * f ) ), w3 = f * f * ( -.5 + .5 * f ), w = w1 + w2, o = ( c + w2 / w ) * p, l = ( c - 1. ) * p, h = ( c + 2. ) * p;
  vec4 r = vec4( textureLod( a, o, 0. ).rgb, 1. ) * w.x * w.y + vec4( textureLod( a, vec2( o.x, l.y ), 0. ).rgb, 1. ) * w.x * w0.y + vec4( textureLod( a, vec2( o.x, h.y ), 0. ).rgb, 1. ) * w.x * w3.y + vec4( textureLod( a, vec2( l.x, o.y ), 0. ).rgb, 1. ) * w0.x * w.y + vec4( textureLod( a, vec2( h.x, o.y ), 0. ).rgb, 1. ) * w3.x * w.y; return max( r.rgb / r.a, vec3( 0. ) ); }
void main() {
  vec3 c = I( textureLod( b, u, 0. ).rgb ); if ( k >= 1. ) { gl_FragColor = vec4( T( textureLod( b, u, 0. ).rgb ), 1. ); return; }
  if ( s < .5 ) { gl_FragColor = vec4( O( mix( I( textureLod( a, u, 0. ).rgb ), c, k ) ), 1. ); return; } /* kamera duruyor: yalnız birikir */
  float z = textureLod( d, u, 0. ).r; for ( int i = 0; i < 4; i ++ ) z = min( z, textureLod( d, u + p * vec2( i < 2 ? -1. : 1., ( i & 1 ) == 0 ? -1. : 1. ), 0. ).r );
  vec4 h = M * vec4( vec3( u, z ) * 2. - 1., 1. ); vec2 v = h.xy / h.w * .5 + .5; if ( h.w <= 0. || v.x < 0. || v.x > 1. || v.y < 0. || v.y > 1. ) { gl_FragColor = vec4( T( textureLod( b, u, 0. ).rgb ), 1. ); return; }
  vec3 m1 = c, m2 = c * c; for ( int i = 0; i < 9; i ++ ) { if ( i == 4 ) continue; vec3 q = I( textureLod( b, u + p * vec2( float( i % 3 ) - 1., float( i / 3 ) - 1. ), 0. ).rgb ); m1 += q; m2 += q * q; } m1 /= 9.; vec3 g = sqrt( max( m2 / 9. - m1 * m1, vec3( 0. ) ) ) * 1.15 + 1e-4, e = I( G( v ) ), o = e - m1, t = abs( o / g ); e = m1 + o / max( 1., max( t.x, max( t.y, t.z ) ) );
  gl_FragColor = vec4( O( mix( e, c, max( k + .07 * min( 1., length( ( v - u ) / p ) / 24. ), clamp( textureLod( b, u, 0. ).a - 1., 0., 1. ) ) ) ), 1. ); /* kuşlar alfa 2 yazar: küçük ve hızlı olduklarından geçmişle karışırsa silinirler */
}`);
  },
  render(r, wb, rb) {
    if (!this.q) this.kur(); const tm = r.toneMapping, q = this.q.material.uniforms; r.toneMapping = THREE.NoToneMapping;
    if (this.ta) { const U = this.t.material.uniforms, n = this.n; U.a.value = this.a.texture; U.b.value = rb.texture; U.d.value = rb.depthTexture; U.p.value.set(1 / rb.width, 1 / rb.height); U.x.value = r.toneMappingExposure; U.M.value.copy(this.vp).invert().premultiply(this.ev); U.s.value = n > 2 ? 0 : 1; U.k.value = this.sil ? 1 : n ? 1 / (9 + n) : .10; r.setRenderTarget(this.b); this.t.render(r); this.sil = false; this.ev.copy(this.vp); }
    else { q.a.value = this.a.texture; q.b.value = rb.texture; q.k.value = 1 / Math.max(1, this.n); r.setRenderTarget(this.b); this.q.render(r); this.sil = true; }
    [this.a, this.b] = [this.b, this.a]; q.b.value = this.a.texture; q.k.value = 1; r.setRenderTarget(wb); this.q.render(r); r.toneMapping = tm;
  } };
function biriktir() { // her karede çağrılır; görüntüyü değiştiren hiçbir şey yoksa birikimi sürdürür
  const c = A.cam, im = [c.position.x, c.position.y, c.position.z, ...c.quaternion.toArray(), c.fov, A.tod, A.ayr ?? 0, A.kayma ?? 0, A.mode, A.floor, A.hq, A.rk, EV.zaman, ...DOORS.map(d => d.t)].map(v => typeof v === 'number' ? v.toFixed(5) : v).join();
  if (im !== ACC.imza || A.R.shadowMap.needsUpdate) { ACC.imza = im; ACC.n = 0; } else ACC.n++;
  const n = ACC.n, d = EV.scr, ky = A.mode === 'site' ? (A.kayma ?? 0) * d.y : 0, ta = ACC.ta = (A.hq !== false || A.zayif) /* trafik akarken durağan birikim olmaz: kenarları bu yumuşatır */ && !TELEFON() && !ikiKat(), i = ta ? 1 + (ACC.f = (ACC.f + 1) % 32) : n; ACC.enabled = ta || n > 0; EV.kare = ta ? ACC.f : n; if (ACC.md !== A.mode) { ACC.md = A.mode; ACC.sil = true; }
  if (ta) { if (ky) c.setViewOffset(d.x, d.y, 0, ky, d.x, d.y); else if (c.view) c.clearViewOffset(); c.updateMatrixWorld(); ACC.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); }
  if (ta || n > 0 || ky) c.setViewOffset(d.x, d.y, ta || n > 0 ? hal(i, 2) - .5 : 0, (ta || n > 0 ? hal(i, 3) - .5 : 0) + ky, d.x, d.y); else if (c.view) c.clearViewOffset();
  if (performance.now() - (A.canT ?? -1e3) < 150) return; /* trafik ve su akarken her kare zaten yeni */ if (n < BIRIK) A.dirty = Math.max(A.dirty, 1); else A.dirty = 0;
}
