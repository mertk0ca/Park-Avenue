// ---------- Havuz suyu: kırılan mozaik taban, kayan dalgacık, kostik ışık ve gökyüzü yansıması tek yüzeyde hesaplanır ----------
const SULAR = () => [[HAVUZSEKIL, [900, 768], 1.5, 1], [COCUKSEKIL, [1190, 722], .55, 0], [MINIK, [1091, 638], .35, 0]]; // çokgen, merkez, derinlik, kumsal girişi
function suGeo() {
  const P = [], N = [], K = [], n = 10; for (const [p, c, der, kum] of SULAR()) {
    const M = p.length, kenar = (u, v) => { let m = 1e9; for (let i = 0; i < M; i++) { const a = p[i], b = p[(i + 1) % M], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy)); m = Math.min(m, Math.hypot(u - a[0] - dx * t, v - a[1] - dy * t)); } return m * OL; }, hal = i => p.map(q => { const k = Math.pow(i / n, .75), u = lerp(c[0], q[0], k), v = lerp(c[1], q[1], k), d = der * (kum ? lerp(.12, 1, smooth(632, 730, v)) : 1); return [u, v, i === n ? 0 : kenar(u, v), d]; }), H = Array.from({ length: n + 1 }, (_, i) => hal(i));
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = H[i][j], b = H[i + 1][j], d = H[i][(j + 1) % M], e = H[i + 1][(j + 1) % M]; for (const t of [[a, b, e], [a, e, d]]) { const s = (SZ(t[1][0]) - SZ(t[0][0])) * (SX(t[2][1]) - SX(t[0][1])) - (SX(t[1][1]) - SX(t[0][1])) * (SZ(t[2][0]) - SZ(t[0][0])); for (const q of s < 0 ? [t[0], t[2], t[1]] : t) { P.push(SX(q[1]), KOT + .1, SZ(q[0])); N.push(0, 1, 0); K.push(q[2], q[3]); } } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('su', new THREE.Float32BufferAttribute(K, 2)); return g;
}
function suMalzeme() {
  const n = canvasTex(256, 256, (g, w) => { const d = g.createImageData(w, w), f = (x, y) => fbm((x + w) % w / 32, (y + w) % w / 32, 8, 8, 4), H = new Float32Array(w * w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) H[y * w + x] = f(x, y); const h = (x, y) => H[((y + w) % w) * w + (x + w) % w]; for (let y = 0, i = 0; y < w; y++) for (let x = 0; x < w; x++, i += 4) { const q = (h(x + 1, y) - h(x - 1, y)) * 4.5, p = (h(x, y + 1) - h(x, y - 1)) * 4.5; d.data[i] = 127.5 - q * 127; d.data[i + 1] = 127.5 - p * 127; d.data[i + 2] = 255 * Math.pow(1 - Math.abs(h(x, y) * 2 - 1), 7); d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); n.colorSpace = THREE.NoColorSpace; n.wrapS = n.wrapT = THREE.RepeatWrapping;
  const m = dis({ color: '#ffffff', roughness: .07 }); m.defines.EV_GOK = '.03'; m.onBeforeCompile = s => {
    s.uniforms.dalga = { value: n }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 su; varying vec2 vSu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = su;');
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', `#include <envmap_physical_pars_fragment>\nvarying vec2 vSu; uniform sampler2D dalga; float suKos = 0.; vec3 suDip = vec3( 0. );
      vec2 suN( vec2 p ) { float t = ev.zaman; return ( texture2D( dalga, p * .17 + vec2( .021, .013 ) * t ).xy + texture2D( dalga, p.yx * .29 - vec2( .017, .026 ) * t ).xy + texture2D( dalga, p * .061 + vec2( -.008, .011 ) * t ).xy - 1.5 ); }
      float cizik( vec2 p, float a, float e ) { vec2 f = fwidth( p ) + 1e-4, d = abs( fract( p / a - .5 ) - .5 ) * a; vec2 k = ( 1. - smoothstep( vec2( e ), e + f * 1.5, d ) ) * min( vec2( 1. ), e * 2.5 / f ); return max( k.x, k.y ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 suW = cameraPosition - ( vec4( vViewPosition, 0. ) * viewMatrix ).xyz, suV = normalize( suW - cameraPosition ); vec2 sn = suN( suW.xz ); vec3 suR = refract( suV, normalize( vec3( sn.x * .5, 1., sn.y * .5 ) ), .75 ); float suD = vSu.y, yol = suD / max( -suR.y, .3 ); vec2 dip = suW.xz + suR.xz * yol;
      float duv = smoothstep( .0, .25, vSu.x - length( suR.xz ) * yol * .55 ); // kenara yakın bakış yan duvara çarpar
      float hk = fract( sin( dot( floor( dip / .3 ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ), tk = min( 1., .25 / ( max( fwidth( dip.x ), fwidth( dip.y ) ) + 1e-4 ) ); vec3 mz = mix( vec3( .62, .80, .80 ), vec3( .46, .72, .76 ), mix( .5, hk, tk ) ); mz = mix( mz, vec3( .84, .88, .85 ), cizik( dip, .3, .012 ) * .7 ); mz = mix( mz, vec3( .86, .80, .66 ), 1. - smoothstep( .2, .75, suD ) ); // sığ yerde kum rengi
      mz = mix( vec3( .50, .74, .78 ) * ( .8 + .3 * cizik( suW.xz * 1.3, .3, .02 ) ), mz, duv );
      float t2 = ev.zaman * .055; suKos = min( texture2D( dalga, dip * .33 + vec2( t2, t2 * .6 ) ).z, texture2D( dalga, dip.yx * .27 - vec2( t2 * .7, t2 ) ).z ); suKos = suKos * smoothstep( .05, .35, suD );
      suDip = mz * exp( -vec3( .62, .10, .055 ) * ( yol + suD * .6 ) * 1.15 ); diffuseColor.rgb = suDip * ( .86 + suKos * 1.15 ); diffuseColor.rgb = mix( vec3( .8, .82, .8 ), diffuseColor.rgb, smoothstep( .02, .1, vSu.x ) * .65 + .35 );`)
      .replace('#include <normal_fragment_maps>', `{ float ua = length( vViewPosition ); normal = normalize( ( viewMatrix * vec4( normalize( vec3( sn.x * .34, 1., sn.y * .34 ) * vec3( 1. / ( 1. + ua * .012 ), 1., 1. / ( 1. + ua * .012 ) ) ), 0. ) ).xyz ); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += suDip * vec3( .55, 1.25, 1.35 ) * ( .42 + suKos * 1.1 ) * ( .65 + .6 * exp( -vSu.x * .5 ) ) * ev.lamp * ev.dis;');
  }; return m;
}
// Havuz başı: merdiven küpeşteleri, atlama taşı, su içindeki oturma basamağı
function havuzEsya(K, ko, d) {
  for (const a of [.35, 2.55, 3.75, 5.6]) { const u = 900 + 139 * Math.cos(a), v = 768 + 139 * Math.sin(a); ko(u, v, -a + PI / 2, () => { for (const s of [-.27, .27]) K.tube('gkrom', [[s, -.5, -.42], [s, .35, -.4], [s, .92, -.18], [s, .9, .22], [s, .2, .5]], .022, { n: 18, s: 6 }); for (const y of [-.1, .12]) K.box('gkrom', .54, .03, .1, 0, y, -.42, d); }); }
}
