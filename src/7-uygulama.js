// ---------- Sahne, ışık, gezinti, stil değiştirme ----------
const $ = q => document.querySelector(q);
const tick = () => new Promise(r => setTimeout(r, 0));
// Yükleme sırasında ekran kartına iş küçük parçalar halinde verilir: kart kuyruğu bitirmeden yenisi gönderilmez, açılış çubuğu bu arada akıcı çizilir
const kartBekle = async () => { const g = A.R.getContext(); if (document.hidden || !g.fenceSync) return tick(); const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); const t = performance.now(); do await new Promise(r => setTimeout(r, 4)); while (f && performance.now() - t < 900 && !document.hidden && g.getSyncParameter(f, g.SYNC_STATUS) !== g.SIGNALED); g.deleteSync(f); };
async function derleSirayla(...K) { const R = A.R, gor = derleSirayla.g ??= new Set(), L = []; for (const k of K) k.traverse(o => { if (!o.material || !o.geometry) return; for (const m of [o.material].flat()) { const a = m.uuid + (o.isInstancedMesh ? 'i' : '') + (o.instanceColor ? 'c' : '') + (o.receiveShadow ? 'g' : ''); if (!gor.has(a)) { gor.add(a); L.push(o); break; } } }); let nb = 0; for (const o of L) { const c = o.children; o.children = []; R.setRenderTarget(A.cmp.readBuffer); R.compile(o, A.cam, A.S); R.setRenderTarget(null); o.children = c; if (++nb % 4 === 0) await kartBekle(); } await kartBekle(); }
const EYE = 1.6;

(function patchShaders() {
  const C = THREE.ShaderChunk;
  let s = C.lights_fragment_begin.replace('IncidentLight directLight;', `IncidentLight directLight;
  vec3 wPos = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, wN = inverseTransformDirection( nonPerturbedNormal, viewMatrix ), wOda = wPos + .035 * wN;
  float inx = step( 0.0, wOda.x ) * step( wOda.x, 13.36 ) * step( 0.0, wOda.z ) * step( wOda.z, 7.97 ) * step( -0.05, wOda.y ) * step( wOda.y, 5.75 ), aoK = 1.0, konK = 1.0; vec4 pA = vec4( 0. ); vec3 pB = vec3( 0. );
  #ifdef EV_DIS
    inx = 0.;
  #else
  #ifdef OPAQUE
    { vec2 aoV = evAO( vViewPosition.z, nonPerturbedNormal ); aoK = aoV.x; konK = aoV.y; }
  #endif
  evHacim( wPos + .07 * wN, pA, pB ); pA.rgb *= ev.icp;
  evDuv = pA.rgb * .85; evWin = pA.rgb * pA.a * 6.0; evLam = pA.rgb * ( 1.0 - pA.a ) * 5.0;
  #endif`);
  s = s.replace(/getShadow\( directionalShadowMap\[ i \][^?]*vDirectionalShadowCoord\[ i \] \)/, '( dot( geometryNormal, directLight.direction ) <= 0. ? 1. : inx > .5 ? smoothstep( 0., .06, dot( directLight.direction, viewMatrix[ 2 ].xyz ) ) * evSun( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ] ) : /* dairenin arkası binadır: içeri güneş yalnız pencere cephesinden girer */ evSun( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ] ) * evSite( wPos + .12 * wN ) * ev.dis * ev.gk )'); C.lights_fragment_begin = s;
  C.lights_fragment_end = `
  #if defined( RE_IndirectDiffuse )
    vec3 oN = inverseTransformDirection( normal, viewMatrix ), oC = ( ev.outC * ( .50 + ( oN.y > 0. ? .42 : .20 ) * oN.y ) * evKuytu( wPos + oN * .25 ) + ev.spill * exp( -max( wPos.z - 8.0, 0.0 ) * .55 ) * step( 7.9, wPos.z ) * smoothstep( 3.0, .0, wPos.y ) * smoothstep( -1.6, .8, wPos.x ) * ( 1. - smoothstep( 12.6, 15., wPos.x ) ) + evGece( wPos, oN ) ) * ev.dis;
    vec3 icE = pA.rgb * PI * evYon( pB, oN ) * aoK * mix( 1., konK, .82 * smoothstep( .04, .5, length( pB ) ) );
    irradiance = vec3( 0.0 ); iblIrradiance = mix( oC * aoK, icE, inx );
  #endif
  #if defined( RE_IndirectSpecular )
    radiance = mix( ev.outC * .25 * ev.dis, radiance * mix( 1.0, aoK, .8 ), inx );
    #ifdef EV_FLOOR
      if ( ev.reflOn > 0.0 && abs( wPos.y - ev.reflY ) < .05 ) { vec4 rc = ev.reflM * vec4( wPos, 1.0 ); rc.xy += ( normal - nonPerturbedNormal ).xy * .045 * rc.w; radiance = evRefl( ev.refl, rc, mix( .6, 3.0, material.roughness ) ) * 1.05; material.roughness = max( .30, material.roughness * .62 ); } /* yarı mat zemin: yansıma yumuşak ve sönük */
    #elif defined( OPAQUE ) && defined( EV_IC )
      if ( ev.aoOn > .01 && material.roughness < .46 && inx > .5 ) { vec4 yr = evEkran( -vViewPosition + nonPerturbedNormal * .012, reflect( -normalize( vViewPosition ), normal ), material.roughness ); radiance = mix( radiance, yr.rgb, yr.a * ( 1. - smoothstep( .32, .46, material.roughness ) ) ); }
    #endif
  #endif
  #ifdef EV_LAMP
    totalEmissiveRadiance *= max( ev.lamp, mix( .8, 1., evHep( wOda ) ) * inx ) * ev.ek;
  #endif
  #ifdef EV_GOK
    { vec3 gV = normalize( vViewPosition ); float gN = max( dot( normal, gV ), 0. ), gF = EV_GOK + ( 1. - EV_GOK ) * pow( 1. - gN, 5. ); totalEmissiveRadiance += evGok( inverseTransformDirection( reflect( -gV, normal ), viewMatrix ) ) * gF * ev.dis; } // cam ve suda gökyüzü yansıması
  #endif
` + C.lights_fragment_end;
  // Film eğrisi: AgX tabanı, hafif kontrast ve renk geri kazanımı (parlak yüzeyler patlamaz, renkler bağırmaz)
  const a = 'color = agxDefaultContrastApprox( color );'; if (!C.tonemapping_pars_fragment.includes(a)) console.warn('AgX yaması uymadı'); C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(a, a + ' { color = pow( max( color, vec3( 0. ) ), vec3( 1.37 ) ) * 1.05; float agL = dot( color, vec3( .2126, .7152, .0722 ) ); color = max( agL + ( color - agL ) * 1.42, vec3( 0. ) ); }');
})();

const ROOMBOX = [
  ['bahce', 0, -.4, 13.8, 8.0001, 14.4],
  ['banyo4', 0, .1, 3.63, .1, 2.45], ['wc', 0, 3.63, 5.43, .1, 2.45], ['oda3', 0, .1, 3.63, 2.45, 8], ['mutfak', 0, 3.63, 6.2, 3.73, 8], ['salon', 0, 3.63, 13.2, .1, 8],
  ['banyo6', 1, 3.09, 6.14, .1, 2.24], ['banyo10', 1, 6.14, 8.79, .1, 2.24], ['camasir', 1, 8.79, 9.77, .1, 2.24], ['oda5', 1, 0, 3.09, .1, 8], ['oda5', 1, 3, 3.65, 2.2, 8], ['oda7', 1, 3.65, 7.01, 3.66, 8], ['oda8', 1, 7.01, 10.02, 3.66, 8], ['oda9', 1, 10.02, 13.2, 3.66, 8], ['oda9', 1, 11.33, 13.2, 2.75, 3.66], ['hol', 1, 3.65, 13.2, .1, 3.66],
];
const roomAt = (x, y, z) => { const l = y > 2.9 ? 1 : 0; return ROOMBOX.find(r => r[1] === l && x >= r[2] && x <= r[3] && z >= r[4] && z <= r[5])?.[0]; };

const A = { zamanU: { value: 0 }, mode: 'walk', yaw: 0, pitch: 0, pos: V3(8.7, EYE, .9), keys: {}, go: null, fov: 68, dirty: 30, floor: 0, orb: { a: .55, e: .95, r: 15, tx: 6.7, tz: 4.2 } };
window.__ev = A; A.yuru = (...a) => yuruYol(...a); A.ODALAR = ROOMS; A.siteKur = () => siteKur(); A.plan = () => ({ P: Object.fromEntries(Object.entries(PATIKA).map(([k, v]) => [k, egri(v, 60)])), K: KUYRUK, I: ICKENAR, D: DOGU, H: HAVUZSEKIL, C: COCUKSEKIL, KV: KAVIS }); A.adim = dt => update(dt); A.ciz = () => renderFrame(); A.GI = GI; A.KAPI = DOORS; A.FUR = FUR; A.SES = SES; A.SEC = SEC; A.LOD = LOD; A.git = modGit; A.odakla = siteOdak; A.YERLER = YERLER; A.DAIRELER = DAIRELER; A.oda = id => goRoom(ROOMS.find(r => r.id === id)); A.mod = m => { A.ucus = A.suz = A.kalk = null; setMode(m, true); if (m === 'site') siteKur(); }; A.odaH = id => { A.suz = null; goRoom(ROOMS.find(r => r.id === id), true); }; A.muzikKur = muzikKur; A.duraklar = DURAKLAR; // sınama için

async function init() {
  karsila(); await tick(); await tick(); /* açılış yazısı ekran kartında oynar; bu sırada yalnız işlemci işi yapılır */
  const bar = (p, t) => { $('#bar').style.transform = `scaleX(${p / 100})`; if (t && $('#ltxt').textContent !== t) $('#ltxt').textContent = t; };
  const cv = $('#c'), R = A.R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  R.toneMapping = THREE.AgXToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.setClearColor('#dfe7ec');
  R.debug.checkShaderErrors = location.hash.includes('hata'); { const gl = R.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), ad = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; A.gpu = ad; A.zayif = /Intel|Iris|UHD|Vega|Radeon\(TM\) (R\d|Graphics)|Radeon Graphics|Adreno|Mali|PowerVR|SwiftShader|Basic Render|GeForce (MX|9[1-4]0M?)/i.test(ad) && !/Arc/.test(ad); if (A.zayif) { A.pr = Math.min(devicePixelRatio || 1, 1.1); A.prMax = Math.min(devicePixelRatio || 1, 1.25); } if (TELEFON()) { A.pr = Math.min(devicePixelRatio || 1, 1.75); A.prMax = Math.min(devicePixelRatio || 1, 2); } if (A.zayif || TELEFON()) { A.lodK = 1.6; A.hq = false; A.hqOto = true; } /* hafif başlar, cihaz rahatsa kendiliğinden yükselir */ A.tel = TELEFON(); A.prMin = Math.min(devicePixelRatio || 1, TELEFON() ? 1.5 : 1); /* çözünürlük bunun altına inmez */ A.durgun = false; /* trafik her cihazda akar; yetişemeyen cihazda canlandir durdurur */ /* küçük ekranda piksel sayısı zaten az */ }
  const S = A.S = new THREE.Scene(); S.matrixWorldAutoUpdate = false; /* konumlar karede bir kez hesaplanır, her çizim geçişinde değil */ const cam = A.cam = new THREE.PerspectiveCamera(A.fov, 1, .05, 42000); cam.rotation.order = 'YXZ';
  bar(6, 'Işık yükleniyor'); await tick();
  if (location.hash && !location.hash.includes('hata')) history.replaceState(null, '', location.pathname + location.search); /* her açılış baştan başlar: eski sürümün adreste bıraktığı saat ve oda silinir */
  const gm = gardenMaterials(), uydu_ = uyduHazirla(); await Promise.all(SHARED.map(async k => { T[k] = await JOBS(k); })); bar(16);
  T.rugN = T.boucle.normalMap.clone(); T.rugN.repeat.set(9, 12); T.rugN.needsUpdate = true;
  buildEnv(R, S); A.todT = 0;
  // güneş
  const sun = A.sun = new THREE.DirectionalLight('#fff', 5); sun.position.set(6.7 + 5.5, 2.9 + 8, 4 + 11); sun.target.position.set(6.7, 2.9, 4); sun.castShadow = true; const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 32; sun.shadow.mapSize.setScalar(TELEFON() ? 2048 : 4096); sun.shadow.normalBias = .025; sun.shadow.bias = -.0004; sun.shadow.radius = 2.5; S.add(sun, sun.target);
  (A.tm = []).push(['doku', performance.now()]); bar(30, 'Duvarlar örülüyor'); await tick();
  const sh = buildShell(); for (const k of ['low', 'slab', 'up', 'roof']) lambaTopla(sh[k]); const dummy = new Proxy({}, { get: (_, k) => ({ transparent: /[gG]lass|glow/.test(String(k)), userData: { noCast: /^(em|glow)/.test(String(k)) } }) }); A.shell = {};
  for (const k of Object.keys(sh)) { A.shell[k] = sh[k].build(dummy, { keepRole: true }); S.add(A.shell[k]); }
  A.roleMeshes = []; for (const g of Object.values(A.shell)) g.traverse(o => { if (o.userData.role) A.roleMeshes.push(o); });
  for (const d of DOORS) { const g = d.kit.build(dummy, { keepRole: true }); d.pv.add(g); S.add(d.pv); g.traverse(o => { if (o.userData.role) { o.castShadow = d.entry; A.roleMeshes.push(o); } }); }
  A.G = await gm; for (const k of ['leafA', 'leafB']) Object.assign(A.G[k], T.leaf); A.G.outCush = std({ color: '#f2ede2', roughness: .95 }, T.linen); bar(34, 'Bahçe ve site kuruluyor'); await tick(); await uydu_; await yaziBitsin(); disMalzeme(); await tick(); A.site = buildSite(); { const U = PENC.filter(p => p[2] > 2.9), q = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), A.G.pencere, U.length), iw = []; U.forEach(([a, b, y0, y1], i) => { q.setMatrixAt(i, new THREE.Matrix4().compose(V3((a + b) / 2, (y0 + y1) / 2, 8.012), new THREE.Quaternion(), V3(b - a, y1 - y0, 1))); iw.push([4, 2, 0, 5, 1, 7, 1, 3][i % 4 + 4], 1, .02, .62 + i * .04); }); q.geometry.setAttribute('iw', new THREE.InstancedBufferAttribute(new Float32Array(iw.flat()), 4)); q.computeBoundingSphere(); q.userData = { noAO: true, golge: false }; q.renderOrder = 2; A.yuzUst = q; S.add(q); } await tick(); A.bahce = buildBahce(); S.add(A.site, A.bahce, A.gok); A.geceK = []; A.canliK = []; for (const g of [A.site, A.bahce]) g.traverse(o => { if (o.userData.gece) A.geceK.push(o); if (o.userData.canli) A.canliK.push(o); }); A.tm.push(['site', performance.now()]); await tick();
  // son işlem
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: TELEFON() ? 2 : A.zayif ? 0 : 4 /* dizüstü tümleşik kartta kenarları son geçiş yumuşatır */ }), cmp = A.cmp = new EffectComposer(R, rt); /* çoklu örnekleme yalnız sahnenin çizildiği hedefte; ekran geçişleri tek örnekli hedefe yazar */ cmp.renderTarget1.samples = 0; cmp.renderTarget1.depthBuffer = false; if (!TELEFON()) cmp.renderTarget2.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); /* zamansal yumuşatma kameranın hareketini bundan çözer */ { const f = cmp.render.bind(cmp); cmp.render = (...a) => { cmp.readBuffer = cmp.renderTarget2; cmp.writeBuffer = cmp.renderTarget1; f(...a); }; } const rp = new RenderPass(S, cam); cmp.addPass(rp);
  const ciz = (r, rb, sil) => { r.autoClear = false; r.setRenderTarget(rb); if (sil) r.clear(); r.render(S, cam); };
  rp.render = (r, wb, rb) => { const ac = r.autoClear; ikiKat() ? katlariCiz(k => ciz(r, rb, k === 0)) : ciz(r, rb, true); r.autoClear = ac; };
  const ao = A.ao = new GTAOPass(S, cam, 4, 4); ao.updateGtaoMaterial({ radius: .85, distanceExponent: 1.5, thickness: 1.5, scale: 1.55, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1.4, rings: 2, samples: 12 }); ao.blendIntensity = 1;
  // Aynı yarım çözünürlüklü geçişte ikinci kanal: odadaki baskın ışık yönüne doğru ışın izlenir, mobilyalar lambanın altında gölge düşürür
  { const g = ao.gtaoMaterial, C = THREE.ShaderChunk.envmap_physical_pars_fragment, i = C.indexOf('void evHacim'), h = C.slice(i, C.indexOf('// Yönlü yayınık', i)).replaceAll('ev.p', 'hc'); Object.assign(g.uniforms, { hc0: { get value() { return EV.p0; } }, hc1: { get value() { return EV.p1; } } });
    g.fragmentShader = g.fragmentShader.replace('void main() {', 'uniform sampler2D hc0, hc1;\n' + h + '\nvoid main() {').replace('gl_FragColor = FRAGMENT_OUTPUT;', `float kon = 1.; vec3 kW = ( cameraWorldMatrix * vec4( viewPos, 1. ) ).xyz;
      if ( kW.x > -.02 && kW.x < 13.38 && kW.z > 0. && kW.z < 7.98 ) { vec4 kA; vec3 kB; evHacim( kW + .09 * ( cameraWorldMatrix * vec4( viewNormal, 0. ) ).xyz, kA, kB ); float kr = length( kB );
        if ( kr > .03 ) { vec3 kL = normalize( normalize( ( vec4( kB, 0. ) * cameraWorldMatrix ).xyz ) + ( noiseTexel.zwx * 2. - 1. ) * .30 ); if ( dot( kL, viewNormal ) > .0 ) for ( int i = 0; i < 14; i ++ ) { float t = 1.25 * pow( ( float( i ) + .35 + .6 * noiseTexel.y ) / 14., 1.6 ); vec3 q = viewPos + viewNormal * ( .010 - .004 * viewPos.z ) + kL * t, s = getSceneUvAndDepth( q ); if ( s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. ) break; float dz = getViewZ( s.z ) - q.z; if ( dz > .010 + .03 * t && dz < .40 + .5 * t ) { float kn = dot( normalize( ( vec4( kB, 0. ) * cameraWorldMatrix ).xyz ), viewNormal ), ky = ( cameraWorldMatrix * vec4( viewNormal, 0. ) ).y; kon = mix( 1., smoothstep( .25, 1.25, t ) * .85, smoothstep( .08, .42, kn ) * smoothstep( .35, .75, ky ) ); /* yalnız zemin ve masa üstü: duvarda bitki ve sarkıt lekesi bırakmaz */ break; } /* tavanda ve ışığı yalayan yüzeyde leke yapmaz */ } } }
      gl_FragColor = vec4( ao, kon, 1., 1. );`); g.needsUpdate = true; }
  // Gürültü karosu 5x5 olduğundan tam 5x5'lik pencere gürültüyü bire bir söndürür; duvar diplerinde yüzen lekeler böylece kaybolur
  { const pm = ao.pdMaterial, f = pm.fragmentShader; pm.fragmentShader = f.slice(0, f.indexOf('void denoiseSample')) + `void main() {
    float d0 = getDepth( vUv ); vec3 n0 = getViewNormal( vUv ); if ( d0 == 1. || dot( n0, n0 ) == 0. ) { discard; return; }
    vec3 p0 = getViewPosition( vUv, d0 ); float tol = 1. / ( .004 - .006 * p0.z ), w = 0.; vec2 s = vec2( 0. );
    for ( int y = -2; y <= 2; y ++ ) for ( int x = -2; x <= 2; x ++ ) { vec2 u = vUv + vec2( float( x ), float( y ) ) / resolution; float d = getDepth( u ); vec3 q = p0 - getViewPosition( u, d );
      float k = max( 0., 1. - abs( dot( q, n0 ) ) * tol ) * pow( max( dot( n0, getViewNormal( u ) ), 0. ), 4. ) * step( d, .99999 ) + ( x == 0 && y == 0 ? .001 : 0. ); s += k * textureLod( tDiffuse, u, 0. ).rg; w += k; }
    gl_FragColor = vec4( mix( vec2( 1. ), s / w, smoothstep( 1.5, 6., w ) ), 1., 1. ); /* komşusu olmayan piksel (ince kıvrım) gölge sayılmaz */
  }`; pm.needsUpdate = true; }

  ao._overrideVisibility = function () { const c = this._visibilityCache; S.traverseVisible(o => { if (o.userData.noAO) c.push(o); }); c.forEach(o => { o.visible = false; }); }; const aro = ao._renderOverride.bind(ao); ao._renderOverride = (r, m, t, c, a) => ikiKat() ? katlariCiz(k => aro(r, m, t, k ? null : c, k ? null : a)) : aro(r, m, t, c, a); const asz = ao.setSize.bind(ao); ao.setSize = (w, h) => { w = Math.ceil(w / 2); h = Math.ceil(h / 2); asz(w, h); for (const t of new Set([ao.depthTexture, ao.normalRenderTarget.depthTexture])) if (t) { t.dispose(); t.image.width = w; t.image.height = h; t.needsUpdate = true; } }; /* derinlik dokusu hemen yeni boyuta geçmeli */ ao.output = -1; EV.ao = ao.pdRenderTarget.texture; EV.aoD = ao.depthTexture; EV.aoN = ao.normalRenderTarget.texture; cmp.addPass(ISIN); cmp.addPass(ACC);
  A.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .16, .5, 1.3); { const b = A.bloom.setSize.bind(A.bloom); A.bloom.setSize = (w, h) => b(w / 3, h / 3); } /* hale zaten yumuşak: üçte bir çözünürlük yeter */ cmp.addPass(A.bloom); cmp.addPass(sonGecis());
  daireIsikKur(); initTime(); addEventListener('resize', resize); resize();
  // Ekran kartı belleği geri alınırsa (arka plan, düşük bellek, dönüş) görüntü kısa bir örtüyle baştan kurulur; ışık dokuları yeniden üretilir
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); A.kayip = true; document.body.classList.add('yenile'); });
  cv.addEventListener('webglcontextrestored', async () => { try { await dokuYenile(); NORM.yeniden(); buildEnv(R, S); A.agacCek?.(); GI.yeniden?.(); A.kayip = false; A.shT = null; applyTime(true); A.yeniYans = true; resize(); pozSifir(); A.dirty = 40; setTimeout(() => document.body.classList.remove('yenile'), 500); } catch (x) { console.error(x); location.reload(); } });
  const don = () => setTimeout(isikOnar, 120); document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); don(); } }); addEventListener('pageshow', don); screen.orientation?.addEventListener?.('change', don); addEventListener('orientationchange', don);
  // Dış çevrenin gölgelendiricileri mobilya kurulurken arka planda derlenmeye başlar
  const disDerle = (async () => { await derleSirayla(A.site, A.bahce, A.gok); const g = new THREE.Group(), b = new THREE.BoxGeometry(); g.add(new THREE.Mesh(b, A.sgm), new THREE.InstancedMesh(b, A.sgm, 1)); for (const t of LOD.T) { const m = t.hi.material; if (m.alphaTest > 0 && m.map) { g.add(new THREE.InstancedMesh(b, new THREE.MeshBasicMaterial({ map: m.map, alphaTest: .34, colorWrite: false, side: THREE.DoubleSide }), 1)); break; } } R.setRenderTarget(A.sgr); R.compile(g, cam, S); R.setRenderTarget(null); })(); // beklenmez: iç mekân kurulurken ekran kartı bunları derler

  A.tm.push(['kabuk', performance.now()]); buildUI(); let k = 0;
  const M = await buildMaterials(n => { k++; bar(44 + k / n * 16, 'Ahşap, taş ve kumaşlar hazırlanıyor'); }), set = A.set = { M, g: [new THREE.Group(), new THREE.Group()], mir: [], ceil: [] }; A.tm.push(['malzeme', performance.now()]); set.g[1].position.y = F2; k = 0;
  for (const [room, [lv, fn]] of Object.entries(LAY)) { bar(60 + (++k) * 2.1, 'Odalar döşeniyor'); const K = new Kit(); fn(K); lambaTopla(K, lv * F2); const mr = K.mirrors, g = K.build(M); g.userData.room = room; set.g[lv].add(g); set.ceil.push(g.userData.ceil); for (const { geo, m } of mr) addMirror(set, g, geo, m, room); await tick(); }
  set.g.forEach(g => S.add(g)); for (const m of A.roleMeshes) { const r = M[m.userData.role]; if (!r) console.warn('Malzeme yok:', m.userData.role); m.material = r; } for (const m of Object.values(M)) for (const t of ['map', 'normalMap', 'roughnessMap']) if (m[t] && !m[t].__up) { m[t].__up = 1; R.initTexture(m[t]); await kartBekle(); }
  A.tm.push(['mobilya', performance.now()]); bar(94, 'Son ışık ayarı'); yankiHazirla(); A.turV ??= turHazirla(); await tick();
  malzemeAyir(); isikKur(); bindInput(); applyTime(true); A.yeniYans = true; goRoom(ROOMS.find(r => r.id === 'salon'), true); setMode('site', true); siteKur(); update(0); A.tm.push(['son', performance.now()]); await disDerle; await derleSirayla(S); R.setRenderTarget(cmp.readBuffer); /* gölgelendiriciler gerçek çizim hedefine göre, arka planda derlensin */ await R.compileAsync(S, cam); R.setRenderTarget(null); A.tm.push(['derleme', performance.now()]); renderFrame(); R.getContext().finish(); A.tm.push(['ilkkare', performance.now()]); A.ready = true;
  // İlk gezintide takılma olmasın: öbür katın ve maket görünümünün çizimleri açılış ekranı sürerken hazırlanır
  { const md = A.mode, p = A.pos.clone(), yw = A.yaw, ph = A.pitch; for (const id of TELEFON() ? ['bahce', 'hol', 'oda5', 'salon'] : ROOMS.filter(r => !r.sub).map(r => r.id)) { if (A.basladi) break; goRoom(ROOMS.find(r => r.id === id), true); for (const dn of [0, PI]) { A.yaw += dn; update(0); renderFrame(); } bar(97); await tick(); } if (!A.basladi) { setMode('doll', true); update(0); renderFrame(); setMode('walk', true); goRoom(ROOMS.find(r => r.id === 'salon'), true); A.pos.copy(p); A.yaw = yw; A.pitch = ph; if (md !== 'walk') { setMode(md, true); if (md === 'site') siteKur(); } pozSifir(); update(0); renderFrame(); } }
  A.tm.push(['isinma', performance.now()]); bar(100); document.body.classList.add('hazir'); requestAnimationFrame(loop);
  { let n = 0, s = 0, e = performance.now(); const b0 = e, bak = t => { const d = t - e; e = t; s = d < 70 ? s + 1 : 0; A.dirty = Math.max(A.dirty, 3); if (++n < 8 || s < 6 && t - b0 < 2500) return requestAnimationFrame(bak); document.body.classList.add('canli'); A.canli = true; basla(); }; requestAnimationFrame(bak); } // görsel, sahne akıcı çizilmeye başlayınca çekilir: geçiş takılmaz
  A.all = performance.now();
}

function buildEnv(R, S) {
  const e = new THREE.Scene(), b = (c, k, w, h, d, x, y, z, side) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ side: side ?? THREE.FrontSide })); m.material.color.setRGB(c[0] * k, c[1] * k, c[2] * k, THREE.LinearSRGBColorSpace); m.position.set(x, y, z); e.add(m); };
  const K3 = { R: [1, 0, 0], G: [0, 1, 0], B: [0, 0, 1] }; b(K3.B, 1, 12, 6, 12, 0, 0, 0, THREE.BackSide); b(K3.B, 1.75, 11.8, .1, 11.8, 0, 2.9, 0); b(K3.B, .42, 11.8, .1, 11.8, 0, -2.9, 0);
  for (const x of [-3.6, 0, 3.6]) b(K3.R, 1, 2.4, 3.4, .1, x, .5, 5.9); for (const [x, z] of [[-3, -2], [3, -2], [0, 1.5], [0, -4.5]]) b(K3.G, 1, .7, .1, .7, x, 2.8, z); b(K3.B, .14, 4, 2, .5, -2, -2, -5); b(K3.B, .2, .5, 2.4, 4, 5.6, -1.6, -1);
  const p = new THREE.PMREMGenerator(R); S.environment = p.fromScene(e, .035, .1, 50).texture;
}
function addMirror(set, grp, geo, m, room) {
  const p = V3(), q = new THREE.Quaternion(), s = V3(); m.decompose(p, q, s);
  const back = new THREE.Mesh(geo, set.M.mirrorFrame); back.position.copy(p); back.quaternion.copy(q); back.scale.copy(s); back.translateZ(-.001); grp.add(back);
  const r = new Reflector(geo.clone(), { textureWidth: 1024, textureHeight: 1024, clipBias: .002, color: 0xeef0ee }); r.material.fragmentShader = r.material.fragmentShader.replace('blendOverlay( base.rgb, color )', 'base.rgb * color'); /* parlak yüzeylerin rengi kaymasın */ r.position.copy(p); r.quaternion.copy(q); r.scale.copy(s); r.userData.noAO = true; r.visible = false; grp.add(r); const ob = r.onBeforeRender; r.onBeforeRender = () => {}; /* ana çizimin içinde iç içe çizilince her karede bütün malzemeler yeniden hazırlanıyordu: ayna artık önceden, ayrı çizilir */ set.mir.push({ r, room, yap() { const k = [EV.reflOn, EV.glOn, EV.aoOn]; EV.reflOn = EV.glOn = EV.aoOn = 0; ob.call(r, A.R, A.S, A.cam); [EV.reflOn, EV.glOn, EV.aoOn] = k; } });
}

// ---------- Gezinti ----------
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
function ground(x, z, y) { // y: mevcut zemin
  const c = []; let onStair = false; if (z > 7.95 && y < 1) return 0; for (const s of STEPS) if (inPoly(s.p, x, z)) { c.push(s.y); onStair = true; break; }
  if (!onStair) c.push(0); if (x < 11.13 || z > 2.67 || z < .4) c.push(F2);
  let b = null; for (const v of c) if (Math.abs(v - y) < .45 && (b === null || Math.abs(v - y) < Math.abs(b - y))) b = v; return b;
}
const RAD = .2;
function blocked(x, z, y) { for (const l of [y > 1.6 ? 1 : 0]) { for (const r of COL[l]) if (x > r[0] - RAD && x < r[1] + RAD && z > r[2] - RAD && z < r[3] + RAD) return true; if (y < .3 || y > 2.8) for (const r of FUR[l]) if (x > r[0] - .1 && x < r[1] + .1 && z > r[2] - .1 && z < r[3] + .1) return true; } return false; }
function move(dx, dz) {
  A.still = false; const gy = A.gy ?? (A.gy = A.pos.y - EYE), st = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .06)); let ok = false;
  for (let i = 0; i < st; i++) for (const [a, b] of [[dx / st, dz / st], [dx / st, 0], [0, dz / st]]) { if (!a && !b) continue; const x = A.pos.x + a, z = A.pos.z + b, g = ground(x, z, A.gy); if (g === null) continue; if (blocked(x, z, g) && !blocked(A.pos.x, A.pos.z, A.gy)) continue; A.pos.x = x; A.pos.z = z; A.gy = g; ok = true; break; } return ok;
}
function look(x, y, z) { const d = V3(x, y, z).sub(A.pos); A.yaw = Math.atan2(-d.x, -d.z); A.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); }
function goRoom(r, instant) {
  const f = () => { stopTour(); setMode('walk', true); A.go = null; A.fov = 68; const y = r.l * F2; A.pos.set(r.v[0], y + EYE, r.v[1]); A.gy = y; look(r.v[2], y + r.v[3], r.v[4]); A.dirty = 30; A.still = true; A.px = A.pos.x; A.pz = A.pos.z; DOORS.forEach(d => { d.want = 0; }); snapDoors(); }; if (instant) return f(); if (A.ucus) return; if (A.mode === 'doll') { stopTour(); return dollOda(r); } if (A.mode === 'walk' && !A.fin) { stopTour(); A.suz = null; if (suzul(r)) return; }
  gecis(.85); f(); pozSifir(); itme();
}
function setMode(m, quiet) { if (m === A.mode) return; if (!quiet) gecis(1); A.mode = m; A.kayma = 0; A.sakinT = performance.now(); document.body.dataset.mode = m; $('#bas h1').textContent = m === 'site' ? PROJE.ust : m === 'doll' ? PROJE.ad : PROJE.daire; $('#bas p').textContent = m === 'doll' ? PROJE.daire : A.yer?.ad ?? PROJE.ad; /* sitede genel bilgi, içeride dairenin adı */ if (A.suz) { A.suz = null; A.fov = 68; } if (A.ready) document.body.classList.remove('panel', 'yerde'); $('#liste span').textContent = m === 'site' ? 'Daireler' : 'Odalar'; $('#liste').setAttribute('aria-label', m === 'site' ? 'Daire listesi' : 'Oda listesi'); pozSifir(); if (m === 'site') siteKur(); A.katG = null; if (m === 'doll') { A.floor = 2; A.ayr = 1; orbitKur(); if (!quiet) A.yak = { r: A.orb.r, t: 0 }; } A.go = null; document.querySelectorAll('[data-mode]').forEach(b => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', b.dataset.mode === m)); katDugme(); A.dirty = 30; }

function doorTargets() { let best = null, bd = 9; const vx = A.pos.x - (A.px ?? A.pos.x), vz = A.pos.z - (A.pz ?? A.pos.z), sp = Math.hypot(vx, vz); A.px = A.pos.x; A.pz = A.pos.z; if (A.mode === 'site') return; if (A.ucus?.bas) { for (const d of DOORS) d.want = d.kay && A.ucus.kal < 15 ? 1 : 0; return; } if (A.suz) { const s = A.suz, e = Math.min(1, s.t / s.sn), P = [0, .8, 1.6, 2.4, 3.2].map(m => s.c.getPointAt(Math.min(1, yumusakGiris(e) + m / s.L))); for (const d of DOORS) d.want = !d.entry && P.some(p => Math.abs(p.y - d.c.y - EYE) < .8 && Math.hypot(p.x - d.c.x, p.z - d.c.z) < .75) ? 1 : 0; return; } for (const d of DOORS) { const was = d.want; d.want = 0; if (A.mode === 'doll') { d.want = d.entry ? 0 : 1; continue; } if (d.entry || d.level !== (A.pos.y > 3.6 ? 1 : 0)) continue; const q = Math.hypot(A.pos.x - d.c.x, A.pos.z - d.c.z), to = vx * (d.c.x - A.pos.x) + vz * (d.c.z - A.pos.z); if (A.still && !sp) continue; const bak = A.tour && q < 2 && -Math.sin(A.yaw) * (d.c.x - A.pos.x) - Math.cos(A.yaw) * (d.c.z - A.pos.z) > q * .8; const op = q < .5 || bak || (sp > 1e-5 ? q < 1.6 && to > sp * q * .35 : was && q < 1.6); if (op && q < bd) { bd = q; best = d; } } if (best) best.want = 1; }
const kapiKoy = (d, e) => { if (d.kay) d.pv.position.x = d.kay * e; else d.pv.rotation.y = d.closed + d.del * .97 * e; };
function snapDoors() { doorTargets(); for (const d of DOORS) { d.t = d.want; kapiKoy(d, d.t); } A.dirty = 12; }

function update(dt) {
  kilitAdim();
  if (A.fin) stepFinal(dt); if (A.katG) katAdim(dt); if (A.yak) { const y = A.yak; y.t += dt; const u = Math.min(1, y.t / 1.9); A.orb.r = y.r * (1 + .16 * Math.pow(1 - u, 3)); A.dirty = 4; if (u >= 1) A.yak = null; }
  daireIsikAdim(dt); if (A.kalk) { const k = A.kalk; k.t += dt; A.dirty = Math.max(A.dirty, 4); if (k.yon > 0) A.ayr = smooth(.35, 1, k.t / k.sn); if (k.t >= k.sn) { A.kalk = null; if (k.yon < 0) { gecis(.55); goRoom(k.hedef, true); pozSifir(); itme(.5, 1.5); } else A.ayr = 1; } }
  if (A.ucus?.bas) ucusAdim(dt); else if (A.mode === 'site') siteKamera(dt);
  else if (A.mode === 'doll') { const o = A.orb, ty = o.ty, p = V3(o.tx + Math.sin(o.a) * Math.cos(o.e) * o.r, ty + Math.sin(o.e) * o.r, o.tz + Math.cos(o.a) * Math.cos(o.e) * o.r), b = V3(o.tx, ty, o.tz); let f = 40; if (A.fin?.faz === 1) f = finalKamera(p, b); else if (A.kalk) f = kalkKamera(p, b); A.cam.position.copy(p); A.cam.lookAt(b); setFov(f); }
  else {
    if (A.suz) suzAdim(dt); else if (A.tour) { stepTour(dt); if (A.mode === 'walk') A.dirty = Math.max(A.dirty, A.tour?.dur ? 0 : 4); } else if (!A.fin) {
      const k = A.keys, f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), r = (k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0), v = (k.ShiftLeft ? 2.6 : 1.5) * dt, J = A.cubuk; if (r) { A.yaw += r * dt * 1.5; A.dirty = 4; }
      if (f || s) { A.go = null; const sn = Math.sin(A.yaw), cs = Math.cos(A.yaw), L = Math.hypot(f, s); move((-sn * f + cs * s) / L * v, (-cs * f - sn * s) / L * v); A.dirty = 4; }
      if (J) { A.go = null; const sn = Math.sin(A.yaw), cs = Math.cos(A.yaw), q = 1.7 * dt; move((sn * J.y + cs * J.x) * q, (cs * J.y - sn * J.x) * q); A.dirty = 4; }
      if (A.go) yuruAdim(dt);
      const ty = (A.gy ?? 0) + EYE; if (Math.abs(ty - A.pos.y) > .001) { A.pos.y += (ty - A.pos.y) * (1 - Math.exp(-dt * 9)); A.dirty = 4; }
    }
    A.cam.position.copy(A.pos); A.cam.rotation.set(A.pitch, A.yaw, 0); setFov(innerWidth < innerHeight ? Math.min(88, A.fov * 1.147) : A.fov);
  }
  if (A.mode === 'walk') itmeUygula(dt); if (!A.basladi && A.ready && !A.kam && A.mode === 'walk') { const u = (A.nefes = (A.nefes ?? 0) + dt); A.cam.position.x += Math.sin(u * .16) * .16; A.cam.rotation.y += Math.sin(u * .16) * .035; A.dirty = 3; } /* açılışta kamera belli belirsiz süzülür */
  A.kam?.(A.cam); pusulaYaz(); stepTime(dt); pozUygula(dt); doorTargets(); for (const d of DOORS) if (Math.abs(d.want - d.t) > .002) { const hz = A.suz || A.tour?.hiz > 1 ? 3.4 : 1.7; d.t += clamp(d.want - d.t, -dt * 1.7, dt * hz); const e = d.t * d.t * (3 - 2 * d.t); kapiKoy(d, e); A.dirty = 4; }
  const kn = A.mode === 'walk' ? (A.pos.y > 3.1 ? 1 : 0) : -1; if (kn !== A.kn) { A.kn = kn; katDugme(); }
  const room = A.mode === 'walk' ? A.ucus?.bas && A.pos.z > 7.6 ? 'bahce' : roomAt(A.pos.x, A.pos.y, A.pos.z) : null; if (room !== A.room) { A.room = room; const r = ROOMS.find(x => x.id === (room === 'mutfak' ? 'salon' : room)); $('#oda').textContent = r ? r.ad : ''; $('#m2').textContent = r?.m2 ? r.m2 + ' m²' : ''; { const b = $('#bas'); b.classList.remove('yeni'); requestAnimationFrame(() => b.classList.add('yeni')); } document.querySelectorAll('[data-oda]').forEach(b => b.setAttribute('aria-current', b.dataset.oda === room)); }
}
// Pusula: dünyada +x kuzey, +z doğu. İğne kameranın baktığı yöne göre döner; dokununca görüntü yumuşakça kuzeye çevrilir
function pusulaYaz() {
  const m = A.cam.matrixWorld.elements, a = Math.atan2(m[0], m[2]); if (Math.abs(a - (A.psA ?? 9)) < .002) return; A.psA = a; $('#pigne').setAttribute('transform', `rotate(${(a * 180 / PI).toFixed(1)} 22 22)`); $('#pk').style.transform = `translate(${(Math.sin(a) * 36).toFixed(0)}%,${(-Math.cos(a) * 36).toFixed(0)}%)`;
}
function kuzeyeDon() {
  const [o, k] = A.mode === 'site' ? [A.so, 'a'] : A.mode === 'doll' ? [A.orb, 'a'] : [A, 'yaw']; if (!o) return; const b = o[k], f = Math.atan2(Math.sin(-PI / 2 - b), Math.cos(-PI / 2 - b)), t0 = performance.now(); A.still = false;
  const d = () => { const t = Math.min(1, (performance.now() - t0) / 800); o[k] = b + f * t * t * (3 - 2 * t); A.dirty = 6; if (t < 1) requestAnimationFrame(d); }; d();
}
const setFov = f => { const n = A.mode === 'doll' ? 1.5 : A.mode === 'site' ? A.yakin ?? 1.5 : .05; if (A.cam.fov !== f || A.cam.near !== n) { A.cam.near = n; EV.nf.set(n, A.cam.far); A.cam.fov = f; A.cam.updateProjectionMatrix(); } };
function renderFrame() {
  const doll = A.mode === 'doll', site = A.mode === 'site', set = A.set, y = A.pos.y, hi = doll ? A.floor > 0 : y > 3.6, sh = A.shell;
  const yk = site ? 1 : A.mode === 'walk' && A.ucus?.bas ? A.yuzK ?? 0 : 0; A.yuz.visible = yk > .004; if (A.yuz.visible) { A.yuz.position.z = site ? 0 : .24; /* gerçek doğramanın önüne geçer */ for (const m of A.yuzM) { m.opacity = yk; m.depthWrite = yk > .999; } } { const p = A.cam.position.y; EV.sis = UZAKU.sis.value = .00014 * (1 - .94 * smooth(70, 1100, p)); } A.yuzUst.visible = !site && !doll && A.room === 'bahce'; if (A.penK) A.penK.value = site ? 1 : lerp(.3, 1, yk); if (A.tutam) A.tutam.visible = !site; sh.roof.visible = !doll; sh.kes0.visible = doll && A.floor === 0; sh.kes1.visible = doll && A.floor > 0; sh.slab.visible = !doll || A.floor > 0; const rs = doll ? null : reach(), al = !rs || rs.has('salon') || rs.has('hol'), key = rs ? [...rs].sort().join() : '*'; sh.up.visible = doll ? A.floor > 0 : hi || al; sh.low.visible = doll ? A.floor !== 1 : !hi || al;
  set.g[1].visible = !doll || A.floor > 0; set.g[0].visible = !doll || A.floor !== 1; for (const g of set.g) for (const c of g.children) c.visible = !rs || rs.has(c.userData.room); if (key !== A.rk || A.room !== A.rk2) { A.rk2 = A.room; /* önce bulunulan odanın eşyası, sonra duvarlar, en son komşu odalar: örtülen pikseller hesaplanmaz */ for (const g of set.g) for (const c of g.children) { const n = c.userData.room === A.room || A.room === 'mutfak' && c.userData.room === 'salon' ? 0 : .7; c.traverse(o => { if (o.isMesh && !o.isReflector && !o.material.transparent && o.renderOrder >= 0 && o.renderOrder < 1) o.renderOrder = n; }); } if (!A.kabukS) { A.kabukS = 1; for (const q of [sh.roof, sh.slab, sh.up, sh.low]) q.traverse(o => { if (o.isMesh && !o.material.transparent && o.renderOrder === 0) o.renderOrder = .5; }); } } if (key !== A.rk) { A.rk = key; A.yeniYans = true; } /* gölge haritasında zaten bütün odalar var: yeniden çizilmez */ set.ceil.forEach(c => { c.visible = !doll; }); if (site) for (const g of [sh.roof, sh.slab, sh.up, sh.low, ...set.g]) g.visible = false;
  for (const d of DOORS) d.pv.visible = !site && !doll || doll && A.floor === 2 || doll && d.level === A.floor; for (const m of set.mir) m.r.visible = !doll && !site && (m.room === A.room || A.hq !== false && !!rs?.has(m.room) && A.room !== 'bahce' && (m.yer ??= (m.r.updateWorldMatrix(true, false), V3().setFromMatrixPosition(m.r.matrixWorld))).distanceTo(A.cam.position) < 6.5); /* açık kapıdan görünen ayna da yansıtır */
  if (A.R.shadowMap.needsUpdate) { A.S.updateMatrixWorld(); const ks = [sh.kes0, sh.kes1].map(o => { const q = o.visible; o.visible = false; return [o, q]; }), v = [sh.roof, sh.slab, sh.up, sh.low, ...set.g].map(o => { const q = o.visible; o.visible = true; return [o, q]; }); const keep = set.mir.map(m => { const q = m.r.visible; m.r.visible = false; return q; }); const rt = A.srt ??= new THREE.WebGLRenderTarget(8, 8); A.R.setRenderTarget(rt); A.R.render(A.S, A.bosCam ??= new THREE.PerspectiveCamera(1, 1, .001, .002)); A.R.setRenderTarget(null); [...v, ...ks].forEach(([o, q]) => { o.visible = q; }); set.mir.forEach((m, i) => { m.r.visible = keep[i]; }); }
  A.gok.visible = !doll; A.site.visible = site || !doll && disGorunur(); for (const o of A.canliK) o.visible = site ? o.name !== 'arac' || (A.so?.r ?? 0) < 1500 : o.userData.canli === 1 && y > 3.6; A.aracLod?.forEach(f => f()); A.bahceU.visible = !doll; A.bahce.visible = !doll || A.floor === 0; if (doll) A.R.setClearColor(new THREE.Color().setRGB(...A.bg)); A.R.getDrawingBufferSize(EV.scr); sinirYaz(); cimenGuncelle(); simgeYer(); eleme(); if (A.site.visible) lodGuncelle(A.cam); biriktir(); A.S.updateMatrixWorld(); reflections(set);
  ISIN.enabled = A.hq !== false && A.mode !== 'doll'; if (!ISIN.enabled) ISIN.k = 0; if (A.hq === false || site) { A.ao.enabled = false; A.bloom.enabled = A.hq !== false; } else { A.ao.enabled = true; A.bloom.enabled = !doll; A.cam.updateMatrixWorld(); EV.pj.set(A.cam.projectionMatrix.elements[0], A.cam.projectionMatrix.elements[5]); A.ao.render(A.R); } for (const m of set.mir) if (m.r.visible && gF.intersectsObject(m.r)) m.yap(); A.aoK = Math.min(1, (A.aoK ?? 1) + .025); EV.aoOn = A.hq === false || site ? 0 : A.aoK;
  if (SEC.isin?.q.visible && !daireHatYaz()) SEC.isin.q.visible = false; A.cmp.render(); katEtiket(); siteEtiket(); gyerCiz();
}
// Pencerelerin hiçbiri kadrajda değilse dışarısı çizilmez
const PK = [], gF = new THREE.Frustum(), gM = new THREE.Matrix4();
function disGorunur() { const c = A.cam; if (c.position.z > 7.5 || c.position.x < 0 || c.position.x > 13.4) return true; if (!PK.length) for (const [a, b, y0, y1] of PENC) PK.push(new THREE.Box3(V3(a, y0, 7.8), V3(b, y1, 8.1))); c.updateMatrixWorld(); gF.setFromProjectionMatrix(gM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const u = c.position.y > 3.6; return PK.some(k => (k.min.y > 3 || !u) && gF.intersectsBox(k)); }
// Çizim sırasında program değişimini önler: saydam çift yüzler tek geçişte çizilir, aynı malzeme hem tekli hem çoğaltılmış nesnede kullanılıyorsa çoğaltılmışlara eşi verilir
function malzemeAyir() {
  { const f = A.set.M.facade, z = A.zt?.siva; if (z) { for (const k of ['map', 'normalMap']) { const t = f[k] = z[k].clone(); t.repeat.set(1 / 5.3, 1 / 5.3); t.needsUpdate = true; } f.roughnessMap = null; f.color.setRGB(...CEPHE.tas, THREE.LinearSRGBColorSpace).multiplyScalar(1.12); f.normalScale.set(.5, .5); f.needsUpdate = true; } } // dairenin dış duvarı da blokla aynı sıva
  const M = new Map(); A.S.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) { const k = M.get(o.material) ?? M.set(o.material, [[], []]).get(o.material); k[o.isInstancedMesh ? 1 : 0].push(o); } });
  for (const [m, [t, c]] of M) { m.forceSinglePass = true; if (!t.length || !c.length || m.transparent || !m.isMeshStandardMaterial || m.defines?.EV_LAMP !== undefined || m.emissiveIntensity && m.emissive.getHex()) continue; const e = m.clone(); e.defines = { ...m.defines }; e.userData = m.userData; e.onBeforeCompile = m.onBeforeCompile; e.customProgramCacheKey = m.customProgramCacheKey; for (const o of c) o.material = e; }
}
// Adrese #fps eklenince: kare hızı ve o anki kalite. Dokunulmazken site bilerek en çok 30 kare çizer
const FPSAC = location.hash.includes('fps'); let fpsK = null;
function fpsYaz(t) {
  if (!fpsK) { const e = document.createElement('div'); e.id = 'fps'; e.style.cssText = 'position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);z-index:99;padding:5px 10px;border-radius:8px;background:rgba(0,0,0,.72);color:#fff;font:12px/1.35 monospace;text-align:center;white-space:pre;pointer-events:none'; document.body.append(e); fpsK = { e, t, n: 0 }; }
  fpsK.n++; const d = t - fpsK.t; if (d < 500) return; const c = A.R.domElement; fpsK.e.textContent = `${(fpsK.n * 1000 / d).toFixed(0)} kare/sn  ${(d / fpsK.n).toFixed(1)} ms\n${c.width}x${c.height}  (${(A.har ? Math.min(A.pr, A.prMin) : A.pr).toFixed(2)}x)\nefekt ${A.hq === false ? 'kapalı' : 'açık'}  ayrıntı ${A.lodK ?? 1}${A.durgun ? '  trafik durdu' : ''}`; fpsK.t = t; fpsK.n = 0;
}
// Telefonda kamera hareket ederken en düşük çözünürlük, durunca tam çözünürlük
function hareketCoz(t) {
  if (!A.tel || A.lock) return; const c = A.cam, e = A.harE ??= { p: V3(), q: new THREE.Quaternion() }; if (c.position.distanceTo(e.p) > 1e-4 * (1 + (A.mode === 'site' ? A.so?.r ?? 0 : 0)) || c.quaternion.angleTo(e.q) > 2e-4) { A.harT = t; e.p.copy(c.position); e.q.copy(c.quaternion); }
  const h = t - (A.harT ?? -1e5) < 350; if (h !== !!A.har) { A.har = h; if (A.pr > A.prMin + .05) { boyut(innerWidth, innerHeight); A.dirty = Math.max(A.dirty, 2); } }
}
let last = 0, slow = 0, hizli = 0, ema = .016, ciz = false;
// Uyarlanır çözünürlük: yalnız art arda çizilen karelere bakılır; geçiş, mod değişimi ve takılmalar sayılmaz. Akıcıysa çözünürlük yeniden yükselir, yükselince yine yavaşlarsa o basamak tavan olur
function cozunurluk(raw) {
  const s = performance.now(); if (A.lock || document.hidden || raw > .25 || s - (A.sakinT ?? 0) < 3000) return; ema += (Math.min(raw, .06) - ema) * .05; const tav = A.prTavan ?? A.prMax;
  slow = ema > .0245 ? slow + 1 : Math.max(0, slow - 1); hizli = ema < .0186 ? hizli + 1 : 0; const geri = s - (A.yukT ?? -1e5) < 6000, yeni = () => { slow = hizli = 0; ema = .021; A.sakinT = s - 1200; }, kal = v => { A.hq = v; A.hqOto = !v; $('#kalite').setAttribute('aria-pressed', v); A.dirty = 8; };
  // Yavaşsa sırayla: yansıma ve köşe gölgesi, uzak ayrıntı; çözünürlük en son, yalnız 26 karenin altında ve prMin'e kadar. 30 kareye kilitli ekran (pil tasarrufu) çözünürlüğü düşürmez. Az önce yükseltilen basamak yavaşlattıysa geri alınır, bir daha denenmez
  if (slow > (A.zayif || TELEFON() ? 45 : 110)) {
    if (geri && A.yukN === 'pr') { A.prTavan = A.pr = Math.max(A.prMin, A.pr / 1.12); A.yukN = ''; resize(); }
    else if (A.hq !== false) { if (geri && A.yukN === 'hq') A.hqTavan = true; kal(false); } else if ((A.lodK ?? 1) < 1.6) A.lodK = 1.6; else if (A.lodK < 2.4) A.lodK = 2.4;
    else if (ema > .038 && A.pr > A.prMin + .01) { A.pr = Math.max(A.prMin, A.pr * .92); resize(); } yeni(); }
  else if (hizli > 90) { if (A.pr < tav - .01) { A.pr = Math.min(tav, A.pr * 1.12); A.yukN = 'pr'; A.yukT = s; resize(); } else if (A.hq === false && A.hqOto && !A.hqTavan) { kal(true); A.yukN = 'hq'; A.yukT = s; } yeni(); }
}
function loop(t) {
  requestAnimationFrame(loop); if (t - last < (A.zayif || TELEFON() ? 10.5 : 4.6)) return; /* yalnız zayıf cihazda 120 Hz ve üstünde kare atlanır; güçlü bilgisayarda hız sınırı yok */ const raw = (t - last) / 1000, dt = Math.min(.12, raw); last = t; update(dt); canlandir(dt); hareketCoz(t);
  if (A.dirty > 0 && !A.kayip) { A.dirty--; if (ciz) cozunurluk(raw); renderFrame(); ciz = true; if (FPSAC) fpsYaz(t); } else ciz = false; /* boyut değişimi çizimden önce: kare siyah kalmaz */
}
function boyut(w, h) { const p = A.har ? Math.min(A.pr, A.prMin) : A.pr; A.R.setPixelRatio(p); A.R.setSize(w, h, false); A.cmp.setPixelRatio(p); A.cmp.setSize(w, h); A.ao.setSize(w * p, h * p); { const k = p * .45, a = Math.ceil(w * k), b = Math.ceil(h * k); A.rf.setSize(Math.ceil(a * .7), Math.ceil(b * .7)); /* mat parkede bu kadarı yeter */ A.rg.setSize(a, b); A.yeniYans = true; } }
function resize() { const w = innerWidth, h = innerHeight; A.pr ??= Math.min(devicePixelRatio || 1, 1.5); A.prMax ??= A.pr; A.sakinT = performance.now(); boyut(w, h); A.cam.aspect = w / h; A.cam.updateProjectionMatrix(); if (A.mode === 'doll') orbitKur(); { const k = w < h; if (A.dik !== undefined && A.dik !== k && A.mode === 'site' && A.so && !A.ucus) { if (!A.basladi) siteKur(); else if (!A.yer && A.so.r < 560) siteOdak(null); } A.dik = k; } /* ekran dönünce kadraj yeni orana göre kurulur */ A.dirty = 8; }

// ---------- Arayüz ----------
function buildUI() {
  const li = l => ROOMS.filter(r => r.l === l).map(r => `<button data-oda="${r.id}" class="${r.sub ? 'sub' : ''}"><span>${r.ad}</span>${r.m2 ? `<em>${r.m2} m²</em>` : ''}</button>`).join(''); $('#odalar').innerHTML = `<h2>Giriş katı</h2>${li(0)}<h2>Üst kat</h2>${li(1)}`;
  document.querySelectorAll('[data-oda]').forEach(b => { b.onclick = () => { goRoom(ROOMS.find(r => r.id === b.dataset.oda)); KILIT.iste = true; panel(false); }; });
  const panel = v => { document.body.classList.toggle('panel', v); $('#liste').setAttribute('aria-expanded', v); }; $('#liste').onclick = () => panel(!document.body.classList.contains('panel')); panel(false); addEventListener('pointerdown', e => { if (document.body.classList.contains('panel') && !e.target.closest('#sag,.ev')) panel(false); });
  document.querySelectorAll('button[data-mode]').forEach(b => { b.onclick = () => { modGit(b.dataset.mode); KILIT.iste = b.dataset.mode === 'walk'; }; }); $('#tur').onclick = $('#ttekrar').onclick = () => startTour(); $('#tbit').onclick = stopTour; $('#tdur').onclick = () => duraklat(); $('#tgeri').onclick = () => durakGit(-1); $('#tileri').onclick = () => durakGit(1); $('#tgez').onclick = () => { stopTour(); goRoom(KATBAS(0)); KILIT.iste = true; }; konumKur(); document.querySelectorAll('[data-ses]').forEach(b => { b.onclick = () => SES.degistir(); }); SES.seviye();
  document.querySelectorAll('[data-kat]').forEach(b => { b.onclick = () => { if (innerWidth < 760 || innerHeight < 500) panel(false); if (A.mode === 'walk') return goRoom(KATBAS(+b.dataset.kat)); katSec(+b.dataset.kat); }; });
  $('#vakit').innerHTML = DURAK.map(([a, t, k]) => `<button data-vakit="${t}" aria-pressed="false" aria-label="${a}"><i class="uzun">${a}</i><i class="kisa">${k}</i></button>`).join(''); document.querySelectorAll('[data-vakit]').forEach(b => { b.onclick = () => { A.surukle = false; A.todT = +b.dataset.vakit; }; });
  const gs = $('#gun'); gs.oninput = () => { A.surukle = true; A.todT = gs.value / 1000; clearTimeout(A.sbt); A.sbt = setTimeout(() => { A.surukle = false; }, 400); };
  $('#kalite').onclick = e => { A.hq = A.hq === false; A.lock = true; e.currentTarget.setAttribute('aria-pressed', A.hq); A.dirty = 8; }; $('#pusula').onclick = kuzeyeDon; $('#gizle').onclick = () => document.body.classList.add('temiz'); $('#goster').onclick = () => document.body.classList.remove('temiz');
}
function bindInput() {
  const c = $('#c'), P = new Map(); let mv = 0, pd = 0, orta = null; c.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); c.addEventListener('auxclick', e => e.preventDefault());
  // Orta tuş (tekerleğe basılı) sürükleme: bakış dönmez, kamera yerinden kayar
  c.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 1) return; e.stopImmediatePropagation(); orta = e.pointerId; try { c.setPointerCapture(orta); } catch { } KILIT.orta = true; $('#ipucu')?.classList.add('off'); }); c.addEventListener('pointermove', e => { if (orta === null) return; if (!(e.buttons & 4)) { orta = null; KILIT.orta = false; return; } e.stopImmediatePropagation(); if (!KILIT.on) kaydir(e.movementX, e.movementY); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { if (orta !== null && !(e.buttons & 4)) { orta = null; KILIT.orta = false; } });
  kilitKur(); let yeniK = false; c.addEventListener('pointerdown', e => { yeniK = false; if (KILIT.on) { P.set(e.pointerId, [0, 0]); mv = 0; return; } if (e.pointerType === 'mouse' && e.button === 0 && kilitOlur() && !A.suz) { yeniK = !!c.requestPointerLock && !KILIT.yok && matchMedia('(pointer:fine)').matches; if (yeniK) A.go = null; /* bu tıklama yalnız imleci yakalar, yürütmez */ kilitle(); } else if (!e.ilet) c.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') document.body.classList.add('dokun'); P.set(e.pointerId, [e.clientX, e.clientY]); if (A.suz && P.size < 2) { A.suz.iz = 1; /* süzülüş sürerken dokunuş beklenir */ } mv = P.size > 1 ? 99 : 0; pd = 0; if (innerWidth < 760 || innerHeight < 500) { document.body.classList.remove('panel'); $('#liste').setAttribute('aria-expanded', false); } $('#ipucu')?.classList.add('off'); });
  c.addEventListener('pointermove', e => { if (KILIT.on) return; const p = P.get(e.pointerId); if (!p) { if (A.mode === 'site' && e.pointerType === 'mouse') siteGezin(e); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; mv += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) { zoom(pd / d); if (!KILIT.on) kaydir(dx / 2, dy / 2); } pd = d; return; } pd = 0;
    if (A.mode === 'site') { if (!A.ucus) siteSurukle(dx, dy); return; } if (A.mode === 'doll') { if (A.fin?.faz === 1 || A.kalk) return; if (A.katG) A.katG.el = 1; A.orb.a -= dx * .006; A.orb.e = clamp(A.orb.e + dy * .005, .3, 1.5); } else { if (A.fin || A.ucus || A.suz) return; if (A.tour && mv > 6 && !A.tour.dur) duraklat(true); if (!A.tour || A.tour.dur) { const k = e.pointerType === 'touch' ? .0052 * A.fov / 68 : A.cam.fov / innerHeight * PI / 180 * 1.25; A.yaw -= dx * k; A.pitch = clamp(A.pitch - dy * k, -1.3, 1.3); } } A.dirty = 4; });
  const up = e => { if (!P.delete(e.pointerId)) return; pd = 0; if (mv < (e.pointerType === 'touch' ? 14 : 6) && e.type === 'pointerup') { if (A.mode === 'walk') { if (!yeniK) walkTo(KILIT.on ? { clientX: innerWidth / 2, clientY: innerHeight / 2 } : e); } else if (A.mode === 'site') siteTikla(e); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  const zoom = (k, e) => { if (A.ucus || A.kalk || A.suz) return; if (A.mode === 'site') siteYaklas(k, e); else if (A.mode === 'doll') { A.yak = null; if (A.katG) A.katG.r = 1; A.orb.r = clamp(A.orb.r * k, 5, 60); } else A.fov = clamp(A.fov * k, 38, 80); A.dirty = 4; }; c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -160, 160) * (A.mode === 'site' ? .0015 : .0011)), e); }, { passive: false });
  /* Haritadaki yer adları ve daire işaretleri tuvalin üstündedir: üzerlerindeyken de teker ve iki parmak yakınlaştırır, sürükleme haritayı kaydırır; kısa dokunuş adın kendi düğmesine kalır */
  for (const k of [$('#cevre'), $('#yerler')]) { const yol = new Map(), ilet = (e, t = e.type) => { const q = new PointerEvent(t, e); q.ilet = true; c.dispatchEvent(q); };
    k.addEventListener('wheel', e => { e.preventDefault(); c.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });
    k.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; yol.set(e.pointerId, [e.clientX, e.clientY, 0]); ilet(e); });
    k.addEventListener('pointermove', e => { const p = yol.get(e.pointerId); if (!p) return; p[2] += Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]); p[0] = e.clientX; p[1] = e.clientY; if (yol.size > 1 || p[2] > 6) e.preventDefault(); ilet(e); });
    for (const n of ['pointerup', 'pointercancel']) k.addEventListener(n, e => { const p = yol.get(e.pointerId); if (!p) return; const cok = yol.size > 1 || P.size > 1; yol.delete(e.pointerId); /* dokunuş ada aitse tuval onu dokunuş saymaz */ ilet(e, n === 'pointerup' && p[2] < (e.pointerType === 'touch' ? 14 : 6) && !cok ? 'pointercancel' : n); if (p[2] >= (e.pointerType === 'touch' ? 14 : 6) || cok) { const s = ev => { ev.stopPropagation(); ev.preventDefault(); }; k.addEventListener('click', s, { capture: true, once: true }); setTimeout(() => k.removeEventListener('click', s, { capture: true }), 400); } }); }
  cubukKur();
  addEventListener('keydown', e => { if (!A.basladi) return; if (e.target.id === 'gun' && /^(Arrow|Home|End|Page)/.test(e.code)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyM') SES.degistir(); if (e.code === 'Space' && A.tour) { e.preventDefault(); e.target.blur?.(); return duraklat(); } if (e.code === 'KeyG') { const n = DURAK.findIndex(d => d[1] > A.todT + .02); A.todT = DURAK[Math.max(0, n)][1]; } if (e.key === 'Escape') { if (A.mode === 'site' && !A.tour && !A.ucus && document.body.classList.contains('yerde')) return siteOdak(null); document.body.classList.remove('temiz'); stopTour(); } if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { if ((A.tour || A.fin) && !/^Shift/.test(e.code)) { if (A.fin) return; stopTour(); } if (A.mode === 'walk' && !A.ucus) { if (A.suz && !/^Shift/.test(e.code)) { A.gy = A.pos.y > 3 ? F2 : 0; if (Math.abs(A.pos.y - EYE - A.gy) > .05) return; A.suz = null; A.fov = 68; } A.keys[e.code] = 1; if (/^Arrow/.test(e.code)) e.preventDefault(); } } }); addEventListener('keyup', e => { delete A.keys[e.code]; }); addEventListener('blur', () => { A.keys = {}; A.cubuk = null; });
}
// Kaydırma: kamera bakış yönünü koruyarak yana ve ileri geri gider; görüntü parmağın altında kalır
function kaydir(dx, dy) {
  if (!dx && !dy || A.ucus || A.fin?.faz === 1 || A.kalk || A.suz) return; A.dirty = Math.max(A.dirty, 4);
  if (A.mode === 'walk') { if (A.fin || A.tour && !A.tour.dur) return; if (A.tour) stopTour(); A.go = null; const k = .0042 * A.fov / 68, sn = Math.sin(A.yaw), cs = Math.cos(A.yaw), x = -dx * k, y = -dy * k; move(cs * x + sn * y, -sn * x + cs * y); return; }
  const s = A.mode === 'site', o = s ? A.so : A.orb, e = s ? Math.max(o.e, enAz(o.r)) : o.e, k = 2 * o.r * Math.tan(20 * PI / 180) / innerHeight, sn = Math.sin(o.a), cs = Math.cos(o.a), x = -dx * k, y = -dy * k / Math.max(.34, Math.sin(e)), X = cs * x + sn * y, Z = -sn * x + cs * y;
  if (!s) { if (A.katG) A.katG.el = 1; A.yak = null; o.tx = clamp(o.tx + X, -2, 15.4); o.tz = clamp(o.tz + Z, -3, 13); return; }
  if (A.odak) { A.odak = null; o.hr = o.r; } if (A.rotaY) rotaSil(); o.ht ??= o.t.clone(); const u = smooth(420, 900, o.r), c = [lerp(25, o.ht.x, u), lerp(68, o.ht.z, u)], R = lerp(92, 4200, u); let nx = o.ht.x + X, nz = o.ht.z + Z; { const a = nx - 25, b = nz - 68, L = Math.hypot(a, b); if (L > R) { nx = 25 + a * R / L; nz = 68 + b * R / L; } } const ax = nx - o.ht.x, az = nz - o.ht.z; o.ht.x = nx; o.ht.z = nz; o.t.x += ax; o.t.z += az;
  if (A.yer && Math.hypot(o.ht.x - A.yer.p[0], o.ht.z - A.yer.p[2]) > Math.max(14, o.r * .5)) { yerSec(null); document.body.classList.toggle('yerde', o.hr < 90); }
}
// ---------- Telefon: sol başparmakla yürüme çubuğu ----------
function cubukKur() {
  const c = $('#cubuk'), t = c.firstElementChild; let id = null;
  const oku = e => { const b = c.getBoundingClientRect(), R = b.width / 2 - 14; let x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } t.style.transform = `translate(${x * R}px,${y * R}px)`; const m = Math.min(1, L), g = m < .14 ? 0 : (m - .14) / .86; A.cubuk = g ? { x: x / m * g, y: y / m * g } : null; A.dirty = 4; };
  const birak = e => { if (e.pointerId !== id) return; id = null; A.cubuk = null; t.style.transform = ''; };
  c.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; c.setPointerCapture(id); e.preventDefault(); $('#ipucu')?.classList.add('off'); oku(e); }); c.addEventListener('pointermove', e => { if (e.pointerId === id) oku(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, birak); c.addEventListener('contextmenu', e => e.preventDefault());
}
// Ton eşlemesi yapılmış görüntüde kenar yumuşatma: yalnız kenar piksellerinde çalışır, ince renk gürültüsü de bantlanmayı önler
function sonGecis() {
  const o = new OutputPass(), ciz = o.render.bind(o), boy = o.setSize.bind(o), rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), u = { t: { value: rt.texture }, p: { value: new THREE.Vector2() }, k: { value: 1 }, hz: { value: null }, hk: { value: 0 }, sd: { value: 0 }, hp: { value: new THREE.Vector2() } };
  const q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: `
varying vec2 v; uniform sampler2D t, hz; uniform vec2 p, hp; uniform float k, hk, sd;
float L( vec2 u ) { return dot( textureLod( t, u, 0. ).rgb, vec3( .299, .587, .114 ) ); }
void main() {
  vec3 c = textureLod( t, v, 0. ).rgb; float m = dot( c, vec3( .299, .587, .114 ) ), n = L( v + vec2( 0., p.y ) ), s = L( v - vec2( 0., p.y ) ), e = L( v + vec2( p.x, 0. ) ), w = L( v - vec2( p.x, 0. ) );
  float hi = max( m, max( max( n, s ), max( e, w ) ) ), lo = min( m, min( min( n, s ), min( e, w ) ) ), r = hi - lo;
  if ( k > .01 && r > max( .028, hi * .10 ) ) {
    float ne = L( v + p ), sw = L( v - p ), nw = L( v + vec2( -p.x, p.y ) ), se = L( v + vec2( p.x, -p.y ) );
    bool y = abs( nw + ne - 2. * n ) + 2. * abs( w + e - 2. * m ) + abs( sw + se - 2. * s ) < abs( nw + sw - 2. * w ) + 2. * abs( n + s - 2. * m ) + abs( ne + se - 2. * e );
    float a = y ? s : w, b = y ? n : e, ga = abs( a - m ), gb = abs( b - m ), st = y ? p.y : p.x, g = max( ga, gb ) * .25, or = .5 * ( ( ga >= gb ? a : b ) + m ); if ( ga >= gb ) st = -st;
    vec2 o = y ? vec2( p.x, 0. ) : vec2( 0., p.y ), z = v + ( y ? vec2( 0., st * .5 ) : vec2( st * .5, 0. ) ), q1 = z, q2 = z; float d1 = 0., d2 = 0.; bool b1 = false, b2 = false;
    for ( int i = 0; i < 8; i ++ ) { float h = i < 3 ? 1. : i < 6 ? 2. : 4.; if ( !b1 ) { q1 -= o * h; d1 = L( q1 ) - or; b1 = abs( d1 ) >= g; } if ( !b2 ) { q2 += o * h; d2 = L( q2 ) - or; b2 = abs( d2 ) >= g; } if ( b1 && b2 ) break; }
    float x1 = y ? v.x - q1.x : v.y - q1.y, x2 = y ? q2.x - v.x : q2.y - v.y, f = .5 - min( x1, x2 ) / ( x1 + x2 ); if ( ( ( x1 < x2 ? d1 : d2 ) < 0. ) == ( m - or < 0. ) ) f = 0.;
    float sb = clamp( abs( ( 2. * ( n + s + e + w ) + ne + nw + se + sw ) / 12. - m ) / r, 0., 1. ); sb = sb * sb * ( 3. - 2. * sb ); f = max( f, sb * sb * .6 );
    c = mix( c, textureLod( t, v + ( y ? vec2( 0., f * st ) : vec2( f * st, 0. ) ), 0. ).rgb, k );
  }
  if ( hk > 0. ) { vec3 h = .25 * ( textureLod( hz, v + hp * vec2( -1., -1. ), 0. ).rgb + textureLod( hz, v + hp * vec2( 1., -1. ), 0. ).rgb + textureLod( hz, v + hp * vec2( -1., 1. ), 0. ).rgb + textureLod( hz, v + hp, 0. ).rgb ); c = 1. - ( 1. - c ) * ( 1. - h ); } /* ışık hüzmesi: görüntüyü ağartmadan eklenir */
  float z = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5; 
  c = mix( c, c * c * ( 3. - 2. * c ), .20 ); float pl = dot( c, vec3( .299, .587, .114 ) ); c *= mix( vec3( .985, 1., 1.02 ), vec3( 1.006, 1.001, .994 ), smoothstep( .1, .75, pl ) ); /* film tonu: gölgeler serin, ışıklar ılık */
  if ( sd > 0. ) { float y2 = dot( c, vec3( .299, .587, .114 ) ), ys = clamp( ( c.g - max( c.r, c.b ) ) * 5., 0., 1. ); c = mix( c, mix( vec3( y2 ), c, .90 - .16 * ys ) * mix( vec3( 1. ), vec3( 1.06, .985, .97 ), ys ), sd ); } /* dışarıda mimari fotoğraf tonu: yeşiller zeytine döner */
  vec2 kv = ( v - .5 ) * vec2( 1., .82 ); c *= 1. - ( .20 + .10 * sd ) * smoothstep( .10, .56, dot( kv, kv ) * 1.5 ); gl_FragColor = vec4( clamp( c, 0., 1. ) + z / 255., 1. );
}` }));
  o.setSize = (w, h) => { boy(w, h); rt.setSize(w, h); u.p.value.set(1 / w, 1 / h); };
  o.render = (r, wb, rb, ...x) => { o.renderToScreen = false; ciz(r, rt, rb, ...x); o.renderToScreen = true; u.k.value = ACC.enabled ? Math.max(0, 1 - ACC.n / 6) * (ACC.ta ? .5 : 1) : 1; /* duran karede örnekler zaten birikir */ u.hk.value = ISIN.k; u.sd.value = A.mode === 'site' ? 1 - smooth(380, 1300, A.so?.r ?? 0) : A.mode === 'walk' && A.room === 'bahce' ? 1 : 0; u.hz.value = ISIN.i?.texture ?? null; if (ISIN.i) u.hp.value.set(1 / ISIN.i.width, 1 / ISIN.i.height); r.setRenderTarget(null); q.render(r); };
  return o;
}
// ---------- Karşılama ----------
const yaziBitsin = () => Promise.race([Promise.all((document.getElementById('kars')?.getAnimations?.({ subtree: true }) ?? []).filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => 0))), new Promise(r => setTimeout(r, 4500))]).then(tick);
const TELEFON = () => matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 620; const KATBAS = k => ROOMS.find(r => r.id === (k ? 'hol' : 'salon'));
function karsila() { if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('dokun'); }
// Yükleme bitince kendiliğinden başlar: harfler ortadan dışa doğru dağılarak silinir, görsel sahneye erir, denetimler en son belirir
function basla() {
  if (!A.ready || A.basladi) return; const L = $('#load'), B = document.body, ip = $('#ipucu'); A.basladi = true; A.sakinT = performance.now(); L.inert = true; L.style.pointerEvents = 'none'; B.classList.add('cikis'); if (B.classList.contains('dokun')) ip.textContent = 'Bakmak için sürükleyin, yürümek için soldaki çubuğu kullanın ya da zemine dokunun';
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => SES.hazirla(), { once: true, capture: true }); /* tarayıcı sesi ancak ilk dokunuşta açar */
  setTimeout(() => B.classList.remove('karsi'), 1500); setTimeout(() => { L.remove(); B.classList.remove('cikis'); }, 2600); setTimeout(() => ip.classList.add('off'), 14000); A.dirty = 8;
}
function walkTo(e) {
  if (A.tour || A.fin || A.suz || A.ucus) return; const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), A.cam); r.far = 12; const h = r.intersectObjects([A.shell.low, A.shell.up, A.bahceZ], true).find(q => q.object.visible && !/Glass|metal/.test(q.object.userData.role)); if (!h) return;
  if (h.face.normal.y > .9 || h.distance > 1.2) { const z = h.face.normal.y > .9, k = z ? 1 : 1 - .6 / h.distance, y = yuruYol(lerp(A.pos.x, h.point.x, k), lerp(A.pos.z, h.point.z, k), z ? Math.max(0, h.point.y) : A.gy ?? A.pos.y - EYE); A.go = y && { y, v: A.go?.v ?? .5 }; A.dirty = 6; }
}
init().catch(e => { console.error(e); document.body.classList.add('hata'); $('#ltxt').textContent = 'Tur açılamadı: ' + e.message + '. Tarayıcınızda WebGL 2 ve internet bağlantısı gerekir.'; });
