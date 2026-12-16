// ---------- Işık süzmeleri ve ekran geçmişi ----------
// 1) kare yarım boyda mip'li kopyalanır (parlak yüzeylerdeki yansıma ve dış süzmeler bunu okur) 2) içeride pencereden giren güneş havada izlenir 3) ikisi görüntüye eklenir
const ISIN = { enabled: true, needsSwap: true, renderToScreen: false, dispose() {}, setSize(w, h) { const b = [Math.max(1, w >> 1), Math.max(1, h >> 1)]; this.r ??= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.i ??= new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); this.r.setSize(...b); this.i.setSize(...b); EV.ren = this.r.texture; },
  kur() {
    const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', m = (un, f) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f }));
    this.kop = m({ t: { value: null } }, 'uniform sampler2D t; void main(){ gl_FragColor = vec4( min( texture2D( t, u ).rgb, vec3( 40. ) ), 1. ); }');
    this.hav = m({ d: { value: null }, sd: { value: null }, sm: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, pi: { value: new THREE.Matrix4() }, yn: { value: V3_() }, rk: { value: V3_() }, kare: { value: 0 } }, `
uniform sampler2D d; uniform highp sampler2DShadow sd; uniform mat4 sm, cw, pi; uniform vec3 yn, rk; uniform float kare;
void main() {
  vec4 q = pi * vec4( vec3( u, textureLod( d, u, 0. ).r ) * 2. - 1., 1. ); vec3 p = ( cw * vec4( q.xyz / q.w, 1. ) ).xyz, o = cw[3].xyz, v = p - o; float L = length( v ); v /= L; v += vec3( lessThan( abs( v ), vec3( 1e-4 ) ) ) * 1e-4;
  vec3 a = ( vec3( .0, .0, .15 ) - o ) / v, b = ( vec3( 13.3, 5.7, 7.93 ) - o ) / v, mn = min( a, b ), mx = max( a, b ); float t0 = max( 0., max( mn.x, max( mn.y, mn.z ) ) ), t1 = min( L, min( mx.x, min( mx.y, mx.z ) ) ); if ( t1 <= t0 ) { gl_FragColor = vec4( 0. ); return; }
  float j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) + kare * .618034 ), s = 0., dt = ( t1 - t0 ) / 22.;
  for ( int i = 0; i < 22; i ++ ) { vec3 w = o + v * ( t0 + ( float( i ) + j ) * dt ); vec4 c = sm * vec4( w, 1. ); s += textureLod( sd, vec3( c.xy / c.w, c.z / c.w - .0006 ), 0. ); }
  float g = dot( v, yn ), f = .5 + 2.6 * pow( max( g, 0. ), 4. ); gl_FragColor = vec4( rk * s * dt * f, 1. );
}`);
    this.top = m({ t: { value: null }, i: { value: null }, r: { value: null }, k: { value: 0 }, gu: { value: new THREE.Vector3() }, gr: { value: V3_() }, es: { value: 1 }, p: { value: new THREE.Vector2() }, as: { value: 1 } }, `
uniform sampler2D t, i, r; uniform float k, es, as; uniform vec3 gu, gr; uniform vec2 p;
void main() {
  vec3 c = texture2D( t, u ).rgb; if ( k > 0. ) { vec3 s = vec3( 0. ); for ( int y = -1; y <= 2; y ++ ) for ( int x = -1; x <= 2; x ++ ) s += textureLod( i, u + ( vec2( float( x ), float( y ) ) - .5 ) * p, 0. ).rgb; c += s / 16. * k; }
  if ( gu.z > 0. ) { // güneşe doğru ışınsal örnekleme: bina ve ağaç kenarlarından süzülen hüzmeler
    vec2 g = gu.xy - u; float L = length( g * vec2( as, 1. ) ), j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), s = 0.; g *= min( 1., .85 / max( L, 1e-3 ) ); for ( int n = 0; n < 24; n ++ ) { vec2 q = u + g * ( float( n ) + j ) / 24.; if ( q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ) break; s += smoothstep( es, es * 2.6, dot( textureLod( r, q, 2.5 ).rgb, vec3( .3, .6, .1 ) ) ) * ( 1. - float( n ) / 30. ); } c += gr * s / 24. * gu.z * ( .25 + .75 * exp( -L * 2.2 ) ); }
  gl_FragColor = vec4( c, 1. );
}`);
  },
  render(R, wb, rb) {
    if (!this.top) this.kur(); const { kop, hav, top } = this, tm = R.toneMapping, c = A.cam, s = A.sun; kop.material.uniforms.t.value = rb.texture; R.setRenderTarget(this.r); kop.render(R);
    const ic = A.mode === 'walk' && A.room !== 'bahce' && A.ao.enabled && s.intensity > .05 && A.gece < .9, T = top.material.uniforms; T.t.value = rb.texture; T.i.value = this.i.texture; T.r.value = this.r.texture; T.k.value = ic ? 1 : 0; T.p.value.set(1 / this.i.width, 1 / this.i.height); T.as.value = c.aspect;
    if (ic) { const U = hav.material.uniforms, g = s.intensity * .0065 * smooth(.9, .4, A.gece); U.d.value = EV.aoD; U.sd.value = EV.sd; U.sm.value.copy(s.shadow.matrix); U.cw.value.copy(c.matrixWorld); U.pi.value.copy(c.projectionMatrixInverse); U.yn.value.copy(SKYU.sunD.value); U.rk.value.set(s.color.r, s.color.g, s.color.b).multiplyScalar(g); U.kare.value = EV.kare; R.setRenderTarget(this.i); hav.render(R); }
    const d = SKYU.sunD.value, q = this.v ??= V3_(), f = c.getWorldDirection(this.f ??= V3_()), ac = d.dot(f); let gz = 0; if (ac > .15 && (A.gece ?? 0) < .7 && A.mode !== 'doll' && A.hq !== false) { q.copy(d).multiplyScalar(1000).add(c.position).project(c); const x = (q.x + 1) / 2, y = (q.y + 1) / 2; T.gu.value.set(x, y, 0); gz = smooth(.15, .5, ac) * smooth(1.7, 1.0, Math.hypot(x - .5, y - .5) * 1.6); } T.gu.value.z = gz; { const h = SKYU.hor.value, l = .3 * h.x + .6 * h.y + .1 * h.z; T.es.value = l * EV.dis * 1.08; const e = SKYU.sunC.value; T.gr.value.set(e.x, e.y, e.z).multiplyScalar(EV.dis * (A.mode === 'site' || A.room === 'bahce' ? .55 : .25)); }
    R.setRenderTarget(wb); top.render(R); R.toneMapping = tm;
  } };
