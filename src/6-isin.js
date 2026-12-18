// ---------- Işık süzmeleri ve ekran geçmişi ----------
// 1) kare küçük boyda mip'li kopyalanır (parlak yüzeylerdeki yansıma ve dış süzmeler bunu okur) 2) pencereden giren ve ağaçların arasından süzülen güneş, ekranın dörtte biri boyunda tek geçişte hesaplanır; son geçiş bunu görüntüye katar, tam boyda ek geçiş yoktur
const ISIN = { enabled: true, needsSwap: false, renderToScreen: false, k: 0, dispose() {}, setSize(w, h) { const b = k => [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))]; this.r ??= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.i ??= new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }); this.r.setSize(...b(2.5)); this.i.setSize(...b(4)); EV.ren = this.r.texture; },
  kur() {
    const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', m = (un, f) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f }));
    this.kop = m({ t: { value: null } }, 'uniform sampler2D t; void main(){ gl_FragColor = vec4( min( texture2D( t, u ).rgb, vec3( 40. ) ), 1. ); }');
    this.hav = m({ d: { value: null }, sd: { value: null }, r: { value: null }, sm: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, pi: { value: new THREE.Matrix4() }, yn: { value: V3_() }, rk: { value: V3_() }, ic: { value: 0 }, gu: { value: V3_() }, gr: { value: V3_() }, es: { value: 1 }, as: { value: 1 } }, `
uniform sampler2D d, r; uniform highp sampler2DShadow sd; uniform mat4 sm, cw, pi; uniform vec3 yn, rk, gu, gr; uniform float ic, es, as;
void main() {
  vec3 c = vec3( 0. ); float j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
  if ( ic > 0. ) { // odanın havası: gölge haritasında 10 adım
    vec4 q = pi * vec4( vec3( u, textureLod( d, u, 0. ).r ) * 2. - 1., 1. ); vec3 p = ( cw * vec4( q.xyz / q.w, 1. ) ).xyz, o = cw[3].xyz, v = p - o; float L = length( v ); v /= L; v += vec3( lessThan( abs( v ), vec3( 1e-4 ) ) ) * 1e-4;
    vec3 a = ( vec3( .0, .0, .15 ) - o ) / v, b = ( vec3( 13.3, 5.7, 7.93 ) - o ) / v, mn = min( a, b ), mx = max( a, b ); float t0 = max( 0., max( mn.x, max( mn.y, mn.z ) ) ), t1 = min( L, min( mx.x, min( mx.y, mx.z ) ) );
    if ( t1 > t0 ) { float s = 0., dt = ( t1 - t0 ) / 10.; for ( int i = 0; i < 10; i ++ ) { vec3 w = o + v * ( t0 + ( float( i ) + j ) * dt ); vec4 k = sm * vec4( w, 1. ); s += textureLod( sd, vec3( k.xy / k.w, k.z / k.w - .0006 ), 0. ); } c += rk * s * dt * ( .5 + 2.6 * pow( max( dot( v, yn ), 0. ), 4. ) ); }
  }
  if ( gu.z > 0. ) { // güneşe doğru 10 örnek: bina ve ağaç kenarlarından süzülen hüzmeler
    vec2 g = gu.xy - u; float L = length( g * vec2( as, 1. ) ), s = 0.; g *= min( 1., .85 / max( L, 1e-3 ) ); for ( int n = 0; n < 10; n ++ ) { vec2 q = u + g * ( float( n ) + j ) / 10.; if ( q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ) break; s += smoothstep( es, es * 2.6, dot( textureLod( r, q, 3. ).rgb, vec3( .3, .6, .1 ) ) ) * ( 1. - float( n ) / 12.5 ); } c += gr * s / 10. * gu.z * ( .25 + .75 * exp( -L * 2.2 ) ); }
  gl_FragColor = vec4( 1. - exp( -c ), 1. );
}`);
  },
  render(R, wb, rb) {
    if (!this.hav) this.kur(); const { kop, hav } = this, tm = R.toneMapping, c = A.cam, s = A.sun, T = hav.material.uniforms, ex = R.toneMappingExposure; kop.material.uniforms.t.value = rb.texture; R.setRenderTarget(this.r); kop.render(R);
    const ic = A.mode === 'walk' && A.room !== 'bahce' && A.ao.enabled && s.intensity > .05 && A.gece < .9; T.ic.value = ic ? 1 : 0; T.r.value = this.r.texture; T.as.value = c.aspect; T.sd.value = EV.sd; /* dışarıda kullanılmasa da bağlı olmalı: boş gölge dokusuyla çizim reddedilir, ekrana düz silme rengi biner */
    if (ic) { const g = s.intensity * .0040 * ex * smooth(.9, .4, A.gece) * smooth(0, .06, SKYU.sunD.value.z); T.d.value = EV.aoD; T.sm.value.copy(s.shadow.matrix); T.cw.value.copy(c.matrixWorld); T.pi.value.copy(c.projectionMatrixInverse); T.yn.value.copy(SKYU.sunD.value); T.rk.value.set(s.color.r, s.color.g, s.color.b).multiplyScalar(g); }
    const d = SKYU.sunD.value, q = this.v ??= V3_(), f = c.getWorldDirection(this.f ??= V3_()), ac = d.dot(f); let gz = 0; if (ac > .15 && (A.gece ?? 0) < .7) { q.copy(d).multiplyScalar(1000).add(c.position).project(c); const x = (q.x + 1) / 2, y = (q.y + 1) / 2; T.gu.value.set(x, y, 0); gz = smooth(.15, .5, ac) * smooth(1.7, 1.0, Math.hypot(x - .5, y - .5) * 1.6); } T.gu.value.z = gz;
    if (gz > 0) { const h = SKYU.hor.value, l = .3 * h.x + .6 * h.y + .1 * h.z, e = SKYU.sunC.value; T.es.value = l * EV.dis * 1.08; T.gr.value.set(e.x, e.y, e.z).multiplyScalar(EV.dis * ex * (A.mode === 'site' || A.room === 'bahce' ? .36 : .16)); }
    this.k = ic || gz > 0 ? 1 : 0; if (this.k) { R.setRenderTarget(this.i); hav.render(R); } R.toneMapping = tm;
  } };
