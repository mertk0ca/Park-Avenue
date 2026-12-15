// ---------- Sahne, ışık, gezinti, stil değiştirme ----------
const $ = q => document.querySelector(q);
const tick = () => new Promise(r => setTimeout(r, 0));
const EYE = 1.6;

(function patchShaders() {
  const C = THREE.ShaderChunk;
  let s = C.lights_fragment_begin.replace('IncidentLight directLight;', `IncidentLight directLight;
  vec3 wPos = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, wN = inverseTransformDirection( nonPerturbedNormal, viewMatrix ), wOda = wPos + .035 * wN;
  float inx = step( 0.0, wOda.x ) * step( wOda.x, 13.36 ) * step( 0.0, wOda.z ) * step( wOda.z, 7.97 ) * step( -0.05, wOda.y ) * step( wOda.y, 5.75 ), aoK = 1.0; vec4 pA = vec4( 0. ); vec3 pB = vec3( 0. );
  #ifdef EV_DIS
    inx = 0.;
  #else
  #ifdef OPAQUE
    aoK = evAO( vViewPosition.z, nonPerturbedNormal );
  #endif
  evHacim( wPos + .07 * wN, pA, pB );
  evDuv = pA.rgb * .85; evWin = pA.rgb * pA.a * 6.0; evLam = pA.rgb * ( 1.0 - pA.a ) * 5.0;
  #endif`);
  s = s.replace(/getShadow\( directionalShadowMap\[ i \][^?]*vDirectionalShadowCoord\[ i \] \)/, '( inx > .5 ? evSun( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ] ) : evSun( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ] ) * evSite( wPos + .12 * wN ) * ev.dis * ev.gk )'); C.lights_fragment_begin = s;
  C.lights_fragment_end = `
  #if defined( RE_IndirectDiffuse )
    vec3 oN = inverseTransformDirection( normal, viewMatrix ), oC = ( ev.outC * ( .62 + .38 * oN.y ) + ev.spill * exp( -max( wPos.z - 8.0, 0.0 ) * .55 ) * step( 7.9, wPos.z ) * smoothstep( 3.0, .0, wPos.y ) + evGece( wPos, oN ) ) * ev.dis;
    vec3 icE = pA.rgb * PI * evYon( pB, oN ) * aoK;
    irradiance = vec3( 0.0 ); iblIrradiance = mix( oC * aoK, icE, inx );
  #endif
  #if defined( RE_IndirectSpecular )
    radiance = mix( ev.outC * .25 * ev.dis, radiance * mix( 1.0, aoK, .8 ), inx );
    #ifdef EV_FLOOR
      if ( ev.reflOn > 0.0 && abs( wPos.y - ev.reflY ) < .05 ) { vec4 rc = ev.reflM * vec4( wPos, 1.0 ); rc.xy += ( normal - nonPerturbedNormal ).xy * .045 * rc.w; radiance = evRefl( ev.refl, rc, mix( .2, 3.0, material.roughness ) ) * 1.35; material.roughness *= .4; }
    #endif
  #endif
  #ifdef EV_LAMP
    totalEmissiveRadiance *= max( ev.lamp, evHep( wOda ) * inx ) * ev.ek;
  #endif
  #ifdef EV_GOK
    { vec3 gV = normalize( vViewPosition ); float gN = max( dot( normal, gV ), 0. ), gF = EV_GOK + ( 1. - EV_GOK ) * pow( 1. - gN, 5. ); totalEmissiveRadiance += evGok( inverseTransformDirection( reflect( -gV, normal ), viewMatrix ) ) * gF * ev.dis; } // cam ve suda gökyüzü yansıması
  #endif
` + C.lights_fragment_end;
  // Film eğrisi: AgX tabanı, hafif kontrast ve renk geri kazanımı (parlak yüzeyler patlamaz, renkler bağırmaz)
  const a = 'color = agxDefaultContrastApprox( color );'; if (!C.tonemapping_pars_fragment.includes(a)) console.warn('AgX yaması uymadı'); C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(a, a + ' { color = pow( max( color, vec3( 0. ) ), vec3( 1.27 ) ) * 1.04; float agL = dot( color, vec3( .2126, .7152, .0722 ) ); color = max( agL + ( color - agL ) * 1.3, vec3( 0. ) ); }');
})();

const ROOMBOX = [
  ['bahce', 0, -.4, 13.8, 8.0001, 14.4],
  ['banyo4', 0, .1, 3.63, .1, 2.45], ['wc', 0, 3.63, 5.43, .1, 2.45], ['oda3', 0, .1, 3.63, 2.45, 8], ['mutfak', 0, 3.63, 6.2, 3.73, 8], ['salon', 0, 3.63, 13.2, .1, 8],
  ['banyo6', 1, 3.09, 6.14, .1, 2.24], ['banyo10', 1, 6.14, 8.79, .1, 2.24], ['camasir', 1, 8.79, 9.77, .1, 2.24], ['oda5', 1, 0, 3.09, .1, 8], ['oda5', 1, 3, 3.65, 2.2, 8], ['oda7', 1, 3.65, 7.01, 3.66, 8], ['oda8', 1, 7.01, 10.02, 3.66, 8], ['oda9', 1, 10.02, 13.2, 3.66, 8], ['oda9', 1, 11.33, 13.2, 2.75, 3.66], ['hol', 1, 3.65, 13.2, .1, 3.66],
];
const roomAt = (x, y, z) => { const l = y > 2.9 ? 1 : 0; return ROOMBOX.find(r => r[1] === l && x >= r[2] && x <= r[3] && z >= r[4] && z <= r[5])?.[0]; };

const A = { zamanU: { value: 0 }, mode: 'walk', yaw: 0, pitch: 0, pos: V3(8.7, EYE, .9), keys: {}, go: null, fov: 68, dirty: 30, floor: 0, orb: { a: .55, e: .95, r: 15, tx: 6.7, tz: 4.2 } };
window.__ev = A; A.siteKur = () => siteKur(); A.plan = () => ({ P: Object.fromEntries(Object.entries(PATIKA).map(([k, v]) => [k, egri(v, 60)])), K: KUYRUK, I: ICKENAR, D: DOGU, H: HAVUZSEKIL, C: COCUKSEKIL, KV: KAVIS }); A.adim = dt => update(dt); A.ciz = () => renderFrame(); A.GI = GI; A.KAPI = DOORS; A.FUR = FUR; A.SES = SES; A.SEC = SEC; A.LOD = LOD; A.git = modGit; A.odakla = siteOdak; A.YERLER = YERLER; A.DAIRELER = DAIRELER; A.oda = id => goRoom(ROOMS.find(r => r.id === id)); A.mod = m => { A.ucus = A.suz = A.kalk = null; setMode(m, true); if (m === 'site') siteKur(); }; A.odaH = id => { A.suz = null; goRoom(ROOMS.find(r => r.id === id), true); }; A.muzikKur = muzikKur; A.duraklar = DURAKLAR; // sınama için

async function init() {
  karsila();
  const bar = (p, t) => { $('#bar').style.transform = `scaleX(${p / 100})`; if (t && $('#ltxt').textContent !== t) $('#ltxt').textContent = t; };
  const cv = $('#c'), R = A.R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  R.toneMapping = THREE.AgXToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.setClearColor('#dfe7ec');
  R.debug.checkShaderErrors = location.hash.includes('hata'); { const gl = R.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), ad = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; A.gpu = ad; A.zayif = /Intel|Iris|UHD|Vega|Radeon\(TM\) (R\d|Graphics)|Radeon Graphics|Adreno|Mali|PowerVR|SwiftShader|Basic Render|GeForce (MX|9[1-4]0M?)/i.test(ad) && !/Arc/.test(ad); if (A.zayif) A.pr = Math.min(devicePixelRatio || 1, .85); if (TELEFON()) A.pr = Math.min(devicePixelRatio || 1, 1.35); A.durgun = A.zayif || TELEFON(); /* küçük ekranda piksel sayısı zaten az */ }
  const S = A.S = new THREE.Scene(), cam = A.cam = new THREE.PerspectiveCamera(A.fov, 1, .05, 3000); cam.rotation.order = 'YXZ';
  bar(6, 'Işık yükleniyor'); await tick();
  const q = new URLSearchParams(location.hash.slice(1));
  const gm = gardenMaterials(); await Promise.all(SHARED.map(async k => { T[k] = await JOBS(k); })); bar(16);
  T.rugN = T.boucle.normalMap.clone(); T.rugN.repeat.set(9, 12); T.rugN.needsUpdate = true;
  buildEnv(R, S); { const v = q.get('isik'); A.todT = v === null ? 0 : clamp(+v / 100 || 0); }
  // güneş
  const sun = A.sun = new THREE.DirectionalLight('#fff', 5); sun.position.set(6.7 + 5.5, 2.9 + 8, 4 + 11); sun.target.position.set(6.7, 2.9, 4); sun.castShadow = true; const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 32; sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = .025; sun.shadow.bias = -.0004; sun.shadow.radius = 2.5; S.add(sun, sun.target);
  (A.tm = []).push(['doku', performance.now()]); bar(30, 'Duvarlar örülüyor'); await tick();
  const sh = buildShell(); for (const k of ['low', 'slab', 'up', 'roof']) lambaTopla(sh[k]); const dummy = new Proxy({}, { get: (_, k) => ({ transparent: /[gG]lass|glow/.test(String(k)), userData: { noCast: /^(em|glow)/.test(String(k)) } }) }); A.shell = {};
  for (const k of Object.keys(sh)) { A.shell[k] = sh[k].build(dummy, { keepRole: true }); S.add(A.shell[k]); }
  A.roleMeshes = []; for (const g of Object.values(A.shell)) g.traverse(o => { if (o.userData.role) A.roleMeshes.push(o); });
  for (const d of DOORS) { const g = d.kit.build(dummy, { keepRole: true }); d.pv.add(g); S.add(d.pv); g.traverse(o => { if (o.userData.role) { o.castShadow = d.entry; A.roleMeshes.push(o); } }); }
  A.G = await gm; for (const k of ['leafA', 'leafB']) Object.assign(A.G[k], T.leaf); A.G.outCush = std({ color: '#f2ede2', roughness: .95 }, T.linen); bar(34, 'Bahçe ve site kuruluyor'); await tick(); disMalzeme(); await tick(); A.site = buildSite(); { const U = PENC.filter(p => p[2] > 2.9), q = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), A.G.pencere, U.length), iw = []; U.forEach(([a, b, y0, y1], i) => { q.setMatrixAt(i, new THREE.Matrix4().compose(V3((a + b) / 2, (y0 + y1) / 2, 8.012), new THREE.Quaternion(), V3(b - a, y1 - y0, 1))); iw.push([4, 2, 0, 5, 1, 7, 1, 3][i % 4 + 4], 1, .02, .62 + i * .04); }); q.geometry.setAttribute('iw', new THREE.InstancedBufferAttribute(new Float32Array(iw.flat()), 4)); q.computeBoundingSphere(); q.userData = { noAO: true, golge: false }; q.renderOrder = 2; A.yuzUst = q; S.add(q); } await tick(); A.bahce = buildBahce(); S.add(A.site, A.bahce, A.gok); A.geceK = []; A.canliK = []; for (const g of [A.site, A.bahce]) g.traverse(o => { if (o.userData.gece) A.geceK.push(o); if (o.userData.canli) A.canliK.push(o); }); A.tm.push(['site', performance.now()]); await tick();
  // son işlem
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: A.zayif || TELEFON() ? 2 : 4 }), cmp = A.cmp = new EffectComposer(R, rt); const rp = new RenderPass(S, cam), dm = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }) /* ön geçişle asıl çizim arasındaki yuvarlama farkı titreme yapmasın */; cmp.addPass(rp);
  // Derinlik ön geçişi: arkada kalan yüzeyler için ışık hesabı yapılmaz
  const ciz = (r, rb, sil) => { const hid = []; r.autoClear = false; r.setRenderTarget(rb); if (sil) r.clear(); S.traverseVisible(o => { if (o.isMesh && o.userData.noAO) hid.push(o); }); hid.forEach(o => { o.visible = false; }); S.overrideMaterial = dm; r.render(S, cam); S.overrideMaterial = null; hid.forEach(o => { o.visible = true; }); r.render(S, cam); };
  rp.render = (r, wb, rb) => { const ac = r.autoClear; ikiKat() ? katlariCiz(k => ciz(r, rb, k === 0)) : ciz(r, rb, true); r.autoClear = ac; };
  const ao = A.ao = new GTAOPass(S, cam, 4, 4); ao.updateGtaoMaterial({ radius: .85, distanceExponent: 1.5, thickness: 1.5, scale: 1.55, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1.4, rings: 2, samples: 12 }); ao.blendIntensity = 1;
  // Gürültü karosu 5x5 olduğundan tam 5x5'lik pencere gürültüyü bire bir söndürür; duvar diplerinde yüzen lekeler böylece kaybolur
  { const pm = ao.pdMaterial, f = pm.fragmentShader; pm.fragmentShader = f.slice(0, f.indexOf('void denoiseSample')) + `void main() {
    float d0 = getDepth( vUv ); vec3 n0 = getViewNormal( vUv ); if ( d0 == 1. || dot( n0, n0 ) == 0. ) { discard; return; }
    vec3 p0 = getViewPosition( vUv, d0 ); float tol = 1. / ( .004 - .006 * p0.z ), s = 0., w = 0.;
    for ( int y = -2; y <= 2; y ++ ) for ( int x = -2; x <= 2; x ++ ) { vec2 u = vUv + vec2( float( x ), float( y ) ) / resolution; float d = getDepth( u ); vec3 q = p0 - getViewPosition( u, d );
      float k = max( 0., 1. - abs( dot( q, n0 ) ) * tol ) * pow( max( dot( n0, getViewNormal( u ) ), 0. ), 4. ) * step( d, .99999 ) + ( x == 0 && y == 0 ? .001 : 0. ); s += k * textureLod( tDiffuse, u, 0. ).r; w += k; }
    gl_FragColor = vec4( vec3( mix( 1., s / w, smoothstep( 1.5, 6., w ) ) ), 1. ); /* komşusu olmayan piksel (ince kıvrım) gölge sayılmaz */
  }`; pm.needsUpdate = true; }

  ao._overrideVisibility = function () { const c = this._visibilityCache; S.traverseVisible(o => { if (o.userData.noAO) c.push(o); }); c.forEach(o => { o.visible = false; }); }; const aro = ao._renderOverride.bind(ao); ao._renderOverride = (r, m, t, c, a) => ikiKat() ? katlariCiz(k => aro(r, m, t, k ? null : c, k ? null : a)) : aro(r, m, t, c, a); const asz = ao.setSize.bind(ao); ao.setSize = (w, h) => { w = Math.ceil(w / 2); h = Math.ceil(h / 2); asz(w, h); for (const t of new Set([ao.depthTexture, ao.normalRenderTarget.depthTexture])) if (t) { t.dispose(); t.image.width = w; t.image.height = h; t.needsUpdate = true; } }; /* derinlik dokusu hemen yeni boyuta geçmeli */ ao.output = -1; EV.ao = ao.pdRenderTarget.texture; EV.aoD = ao.depthTexture; EV.aoN = ao.normalRenderTarget.texture; cmp.addPass(ACC);
  A.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .16, .5, 1.3); cmp.addPass(A.bloom); cmp.addPass(new OutputPass());
  daireIsikKur(); initTime(); addEventListener('resize', resize); resize();
  // Dış çevrenin gölgelendiricileri mobilya kurulurken arka planda derlenmeye başlar
  { R.setRenderTarget(cmp.readBuffer); R.compile(A.site, cam, S); R.compile(A.bahce, cam, S); R.compile(A.gok, cam, S); R.setRenderTarget(null); const g = new THREE.Group(), b = new THREE.BoxGeometry(); g.add(new THREE.Mesh(b, A.sgm), new THREE.InstancedMesh(b, A.sgm, 1)); R.setRenderTarget(A.sgr); R.compile(g, cam, S); R.setRenderTarget(null); }

  A.tm.push(['kabuk', performance.now()]); buildUI(); let k = 0;
  const M = await buildMaterials(n => { k++; bar(44 + k / n * 16, 'Ahşap, taş ve kumaşlar hazırlanıyor'); }), set = A.set = { M, g: [new THREE.Group(), new THREE.Group()], mir: [], ceil: [] }; A.tm.push(['malzeme', performance.now()]); set.g[1].position.y = F2; k = 0;
  for (const [room, [lv, fn]] of Object.entries(LAY)) { bar(60 + (++k) * 2.1, 'Odalar döşeniyor'); const K = new Kit(); fn(K); lambaTopla(K, lv * F2); const mr = K.mirrors, g = K.build(M); g.userData.room = room; set.g[lv].add(g); set.ceil.push(g.userData.ceil); for (const { geo, m } of mr) addMirror(set, g, geo, m, room); await tick(); }
  set.g.forEach(g => S.add(g)); for (const m of A.roleMeshes) { const r = M[m.userData.role]; if (!r) console.warn('Malzeme yok:', m.userData.role); m.material = r; } for (const m of Object.values(M)) for (const t of ['map', 'normalMap', 'roughnessMap']) if (m[t] && !m[t].__up) { m[t].__up = 1; R.initTexture(m[t]); }
  A.tm.push(['mobilya', performance.now()]); bar(94, 'Son ışık ayarı'); yankiHazirla(); A.turV ??= turHazirla(); await tick();
  isikKur(); bindInput(); applyTime(true); A.yeniYans = true; const room = ROOMS.find(r => r.id === q.get('oda')); goRoom(room ?? ROOMS.find(r => r.id === 'salon'), true); if (q.get('mod') === 'kus') setMode('doll'); else if (!room) { setMode('site', true); siteKur(); } update(0); A.tm.push(['son', performance.now()]); R.setRenderTarget(cmp.readBuffer); /* gölgelendiriciler gerçek çizim hedefine göre, arka planda derlensin */ await R.compileAsync(S, cam); R.setRenderTarget(null); A.tm.push(['derleme', performance.now()]); renderFrame(); R.getContext().finish(); A.tm.push(['ilkkare', performance.now()]); A.ready = true;
  // İlk gezintide takılma olmasın: öbür katın ve maket görünümünün çizimleri açılış ekranı sürerken hazırlanır
  { const md = A.mode, p = A.pos.clone(), yw = A.yaw, ph = A.pitch; for (const id of ['bahce', 'hol', 'oda5', 'salon']) { if (A.basladi) break; goRoom(ROOMS.find(r => r.id === id), true); update(0); renderFrame(); bar(97); await tick(); } if (!A.basladi) { setMode('doll', true); update(0); renderFrame(); setMode('walk', true); goRoom(room ?? ROOMS.find(r => r.id === 'salon'), true); A.pos.copy(p); A.yaw = yw; A.pitch = ph; if (md !== 'walk') { setMode(md, true); if (md === 'site') siteKur(); } pozSifir(); update(0); renderFrame(); } }
  A.tm.push(['isinma', performance.now()]); bar(100); document.body.classList.add('hazir'); requestAnimationFrame(loop);
  { let n = 0, s = 0, e = performance.now(); const b0 = e, bak = t => { const d = t - e; e = t; s = d < 70 ? s + 1 : 0; A.dirty = Math.max(A.dirty, 3); if (++n < 8 || s < 6 && t - b0 < 2500) return requestAnimationFrame(bak); document.body.classList.add('canli'); setTimeout(() => { $('#kare')?.classList.add('dur'); A.canli = true; }, 2900); }; requestAnimationFrame(bak); } // görsel, sahne akıcı çizilmeye başlayınca çekilir: geçiş takılmaz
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
  const r = new Reflector(geo.clone(), { textureWidth: 1024, textureHeight: 1024, clipBias: .002, color: 0xeef0ee }); r.material.fragmentShader = r.material.fragmentShader.replace('blendOverlay( base.rgb, color )', 'base.rgb * color'); /* parlak yüzeylerin rengi kaymasın */ r.position.copy(p); r.quaternion.copy(q); r.scale.copy(s); r.userData.noAO = true; r.visible = false; grp.add(r); const ob = r.onBeforeRender; r.onBeforeRender = (...a) => { const k = [EV.reflOn, EV.glOn]; EV.reflOn = EV.glOn = 0; ob.apply(r, a); [EV.reflOn, EV.glOn] = k; }; set.mir.push({ r, room });
}
function hash() { if (A.ready && A.basladi) history.replaceState(null, '', '#isik=' + Math.round(A.todT * 100) + (A.room ? '&oda=' + A.room : '') + (A.mode === 'doll' ? '&mod=kus' : '')); }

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
function setMode(m, quiet) { if (m === A.mode) return; if (!quiet) gecis(1); A.mode = m; A.sakinT = performance.now(); document.body.dataset.mode = m; $('#bas h1').textContent = m === 'site' ? PROJE.ust : m === 'doll' ? PROJE.ad : PROJE.daire; $('#bas p').textContent = m === 'doll' ? PROJE.daire : A.yer?.ad ?? PROJE.ad; /* sitede genel bilgi, içeride dairenin adı */ if (A.suz) { A.suz = null; A.fov = 68; } if (A.ready) document.body.classList.remove('panel', 'yerde'); $('#liste span').textContent = m === 'site' ? 'Daireler' : 'Odalar'; $('#liste').setAttribute('aria-label', m === 'site' ? 'Daire listesi' : 'Oda listesi'); pozSifir(); if (m === 'site') siteKur(); A.katG = null; if (m === 'doll') { A.floor = 2; A.ayr = 1; orbitKur(); if (!quiet) A.yak = { r: A.orb.r, t: 0 }; } A.go = null; document.querySelectorAll('[data-mode]').forEach(b => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', b.dataset.mode === m)); katDugme(); A.dirty = 30; if (!quiet) hash(); }

function doorTargets() { let best = null, bd = 9; const vx = A.pos.x - (A.px ?? A.pos.x), vz = A.pos.z - (A.pz ?? A.pos.z), sp = Math.hypot(vx, vz); A.px = A.pos.x; A.pz = A.pos.z; if (A.mode === 'site') return; if (A.ucus?.bas) { for (const d of DOORS) d.want = d.kay && A.ucus.kal < 15 ? 1 : 0; return; } if (A.suz) { const s = A.suz, e = Math.min(1, s.t / s.sn), P = [0, .8, 1.6, 2.4, 3.2].map(m => s.c.getPointAt(Math.min(1, yumusakGiris(e) + m / s.L))); for (const d of DOORS) d.want = !d.entry && P.some(p => Math.abs(p.y - d.c.y - EYE) < .8 && Math.hypot(p.x - d.c.x, p.z - d.c.z) < .75) ? 1 : 0; return; } for (const d of DOORS) { const was = d.want; d.want = 0; if (A.mode === 'doll') { d.want = d.entry ? 0 : 1; continue; } if (d.entry || d.level !== (A.pos.y > 3.6 ? 1 : 0)) continue; const q = Math.hypot(A.pos.x - d.c.x, A.pos.z - d.c.z), to = vx * (d.c.x - A.pos.x) + vz * (d.c.z - A.pos.z); if (A.still && !sp) continue; const bak = A.tour && q < 2 && -Math.sin(A.yaw) * (d.c.x - A.pos.x) - Math.cos(A.yaw) * (d.c.z - A.pos.z) > q * .8; const op = q < .5 || bak || (sp > 1e-5 ? q < 1.6 && to > sp * q * .35 : was && q < 1.6); if (op && q < bd) { bd = q; best = d; } } if (best) best.want = 1; }
const kapiKoy = (d, e) => { if (d.kay) d.pv.position.x = d.kay * e; else d.pv.rotation.y = d.closed + d.del * .97 * e; };
function snapDoors() { doorTargets(); for (const d of DOORS) { d.t = d.want; kapiKoy(d, d.t); } A.dirty = 12; }

function update(dt) {
  if (A.fin) stepFinal(dt); if (A.katG) katAdim(dt); if (A.yak) { const y = A.yak; y.t += dt; const u = Math.min(1, y.t / 1.9); A.orb.r = y.r * (1 + .16 * Math.pow(1 - u, 3)); A.dirty = 4; if (u >= 1) A.yak = null; }
  daireIsikAdim(dt); if (A.kalk) { const k = A.kalk; k.t += dt; A.dirty = Math.max(A.dirty, 4); if (k.yon > 0) A.ayr = smooth(.35, 1, k.t / k.sn); if (k.t >= k.sn) { A.kalk = null; if (k.yon < 0) { gecis(.55); goRoom(k.hedef, true); pozSifir(); itme(.5, 1.5); hash(); } else A.ayr = 1; } }
  if (A.ucus?.bas) ucusAdim(dt); else if (A.mode === 'site') siteKamera(dt);
  else if (A.mode === 'doll') { const o = A.orb, ty = o.ty, p = V3(o.tx + Math.sin(o.a) * Math.cos(o.e) * o.r, ty + Math.sin(o.e) * o.r, o.tz + Math.cos(o.a) * Math.cos(o.e) * o.r), b = V3(o.tx, ty, o.tz); let f = 40; if (A.fin?.faz === 1) f = finalKamera(p, b); else if (A.kalk) f = kalkKamera(p, b); A.cam.position.copy(p); A.cam.lookAt(b); setFov(f); }
  else {
    if (A.suz) suzAdim(dt); else if (A.tour) { stepTour(dt); if (A.mode === 'walk') A.dirty = Math.max(A.dirty, A.tour?.dur ? 0 : 4); } else if (!A.fin) {
      const k = A.keys, f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), r = (k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0), v = (k.ShiftLeft ? 2.6 : 1.5) * dt, J = A.cubuk; if (r) { A.yaw += r * dt * 1.5; A.dirty = 4; }
      if (f || s) { A.go = null; const sn = Math.sin(A.yaw), cs = Math.cos(A.yaw), L = Math.hypot(f, s); move((-sn * f + cs * s) / L * v, (-cs * f - sn * s) / L * v); A.dirty = 4; }
      if (J) { A.go = null; const sn = Math.sin(A.yaw), cs = Math.cos(A.yaw), q = 1.7 * dt; move((sn * J.y + cs * J.x) * q, (cs * J.y - sn * J.x) * q); A.dirty = 4; }
      if (A.go) { const dx = A.go.x - A.pos.x, dz = A.go.z - A.pos.z, d = Math.hypot(dx, dz), q = Math.min(d, 2.4 * dt * clamp(d * 1.6, .25, 1)); A.go.t -= dt; if (d < .05 || A.go.t < 0 || !move(dx / d * q, dz / d * q)) A.go = d < .3 ? A.go.n ?? null : null; A.dirty = 6; }
      const ty = (A.gy ?? 0) + EYE; if (Math.abs(ty - A.pos.y) > .001) { A.pos.y += (ty - A.pos.y) * (1 - Math.exp(-dt * 9)); A.dirty = 4; }
    }
    A.cam.position.copy(A.pos); A.cam.rotation.set(A.pitch, A.yaw, 0); setFov(innerWidth < innerHeight ? Math.min(88, A.fov * 1.147) : A.fov);
  }
  if (A.mode === 'walk') itmeUygula(dt); if (!A.basladi && A.ready && !A.kam && A.mode === 'walk') { const u = (A.nefes = (A.nefes ?? 0) + dt); A.cam.position.x += Math.sin(u * .16) * .16; A.cam.rotation.y += Math.sin(u * .16) * .035; A.dirty = 3; } /* açılışta kamera belli belirsiz süzülür */
  A.kam?.(A.cam); stepTime(dt); pozUygula(dt); doorTargets(); for (const d of DOORS) if (Math.abs(d.want - d.t) > .002) { const hz = A.suz || A.tour?.hiz > 1 ? 3.4 : 1.7; d.t += clamp(d.want - d.t, -dt * 1.7, dt * hz); const e = d.t * d.t * (3 - 2 * d.t); kapiKoy(d, e); A.dirty = 4; }
  const kn = A.mode === 'walk' ? (A.pos.y > 3.1 ? 1 : 0) : -1; if (kn !== A.kn) { A.kn = kn; katDugme(); }
  const room = A.mode === 'walk' ? A.ucus?.bas && A.pos.z > 7.6 ? 'bahce' : roomAt(A.pos.x, A.pos.y, A.pos.z) : null; if (room !== A.room) { A.room = room; const r = ROOMS.find(x => x.id === (room === 'mutfak' ? 'salon' : room)); $('#oda').textContent = r ? r.ad : ''; $('#m2').textContent = r?.m2 ? r.m2 + ' m²' : ''; { const b = $('#bas'); b.classList.remove('yeni'); requestAnimationFrame(() => b.classList.add('yeni')); } document.querySelectorAll('[data-oda]').forEach(b => b.setAttribute('aria-current', b.dataset.oda === room)); if (!A.tour && !A.fin) hash(); }
}
const setFov = f => { const n = A.mode === 'doll' ? 1.5 : A.mode === 'site' ? A.yakin ?? 1.5 : .05; if (A.cam.fov !== f || A.cam.near !== n) { A.cam.near = n; EV.nf.set(n, A.cam.far); A.cam.fov = f; A.cam.updateProjectionMatrix(); } };
function renderFrame() {
  const doll = A.mode === 'doll', site = A.mode === 'site', set = A.set, y = A.pos.y, hi = doll ? A.floor > 0 : y > 3.6, sh = A.shell;
  A.yuz.visible = site; A.yuzUst.visible = !site && !doll && A.room === 'bahce'; if (A.penK) A.penK.value = site ? 1 : .3; if (A.tutam) A.tutam.visible = !site; sh.roof.visible = !doll; sh.kes0.visible = doll && A.floor === 0; sh.kes1.visible = doll && A.floor > 0; sh.slab.visible = !doll || A.floor > 0; const rs = doll ? null : reach(), al = !rs || rs.has('salon'), key = rs ? [...rs].sort().join() : '*'; sh.up.visible = doll ? A.floor > 0 : hi || al; sh.low.visible = doll ? A.floor !== 1 : !hi || al;
  set.g[1].visible = !doll || A.floor > 0; set.g[0].visible = !doll || A.floor !== 1; for (const g of set.g) for (const c of g.children) c.visible = !rs || rs.has(c.userData.room); if (key !== A.rk) { A.rk = key; A.R.shadowMap.needsUpdate = true; A.yeniYans = true; } set.ceil.forEach(c => { c.visible = !doll; }); if (site) for (const g of [sh.roof, sh.slab, sh.up, sh.low, ...set.g]) g.visible = false;
  for (const d of DOORS) d.pv.visible = !site && !doll || doll && A.floor === 2 || doll && d.level === A.floor; for (const m of set.mir) m.r.visible = !doll && !site && m.room === A.room;
  if (A.R.shadowMap.needsUpdate) { const ks = [sh.kes0, sh.kes1].map(o => { const q = o.visible; o.visible = false; return [o, q]; }), v = [sh.roof, sh.slab, sh.up, sh.low, ...set.g].map(o => { const q = o.visible; o.visible = true; return [o, q]; }); const keep = set.mir.map(m => { const q = m.r.visible; m.r.visible = false; return q; }); const rt = A.srt ??= new THREE.WebGLRenderTarget(8, 8); A.R.setRenderTarget(rt); A.R.render(A.S, A.bosCam ??= new THREE.PerspectiveCamera(1, 1, .001, .002)); A.R.setRenderTarget(null); [...v, ...ks].forEach(([o, q]) => { o.visible = q; }); set.mir.forEach((m, i) => { m.r.visible = keep[i]; }); }
  A.gok.visible = !doll; A.site.visible = site || !doll && disGorunur(); for (const o of A.canliK) o.visible = site || o.userData.canli === 1 && y > 3.6; A.bahceU.visible = !doll; A.bahce.visible = !doll || A.floor === 0; if (doll) A.R.setClearColor(new THREE.Color().setRGB(...A.bg)); A.R.getDrawingBufferSize(EV.scr); if (A.site.visible) lodGuncelle(A.cam); biriktir(); reflections(set);
  if (A.hq === false || site) { A.ao.enabled = false; A.bloom.enabled = A.hq !== false; } else { A.ao.enabled = true; A.bloom.enabled = !doll; A.cam.updateMatrixWorld(); A.ao.render(A.R); } A.aoK = Math.min(1, (A.aoK ?? 1) + .025); EV.aoOn = A.hq === false || site ? 0 : A.aoK;
  A.cmp.render(); katEtiket(); siteEtiket();
}
// Pencerelerin hiçbiri kadrajda değilse dışarısı çizilmez
const PK = [], gF = new THREE.Frustum(), gM = new THREE.Matrix4();
function disGorunur() { const c = A.cam; if (c.position.z > 7.5 || c.position.x < 0 || c.position.x > 13.4) return true; if (!PK.length) for (const [a, b, y0, y1] of PENC) PK.push(new THREE.Box3(V3(a, y0, 7.8), V3(b, y1, 8.1))); c.updateMatrixWorld(); gF.setFromProjectionMatrix(gM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const u = c.position.y > 3.6; return PK.some(k => (k.min.y > 3 || !u) && gF.intersectsBox(k)); }
let last = 0, slow = 0, hizli = 0, ema = .016, ciz = false;
// Uyarlanır çözünürlük: yalnız art arda çizilen karelere bakılır; geçiş, mod değişimi ve takılmalar sayılmaz. Akıcıysa çözünürlük yeniden yükselir, yükselince yine yavaşlarsa o basamak tavan olur
function cozunurluk(raw) {
  const s = performance.now(); if (A.lock || document.hidden || raw > .25 || s - (A.sakinT ?? 0) < 1400) return; ema += (raw - ema) * .08; const tav = A.prTavan ?? A.prMax;
  slow = ema > .031 ? slow + 1 : Math.max(0, slow - 1); hizli = ema < .0205 ? hizli + 1 : 0;
  if (slow > 40) { slow = 0; hizli = 0; if (s - (A.yukT ?? -1e5) < 6000) A.prTavan = Math.max(.6, A.pr / 1.12 - .001); /* az önce yükselttiysek geri al ve orada kal */ if (A.pr > .67) { A.pr = Math.max(.66, A.pr * .86); resize(); } else if (ema > .042 && A.hq !== false) { A.hq = false; A.hqOto = true; $('#kalite').setAttribute('aria-pressed', false); } }
  else if (hizli > 110) { hizli = 0; if (A.hq === false && A.hqOto) { A.hq = true; A.hqOto = false; $('#kalite').setAttribute('aria-pressed', true); A.yukT = s; } else if (A.pr < tav - .01) { A.pr = Math.min(tav, A.pr * 1.12); A.yukT = s; resize(); } }
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - last) / 1000, dt = Math.min(.12, raw); last = t; update(dt); canlandir(dt);
  if (A.dirty > 0) { A.dirty--; if (ciz) cozunurluk(raw); renderFrame(); ciz = true; } else ciz = false; /* boyut değişimi çizimden önce: kare siyah kalmaz */
}
function resize() { const w = innerWidth, h = innerHeight; A.pr ??= Math.min(devicePixelRatio || 1, 1.5); A.prMax ??= A.pr; A.sakinT = performance.now(); A.R.setPixelRatio(A.pr); A.R.setSize(w, h, false); A.cmp.setPixelRatio(A.pr); A.cmp.setSize(w, h); A.ao.setSize(w * A.pr, h * A.pr); { const k = A.pr * .45, a = Math.ceil(w * k), b = Math.ceil(h * k); A.rf.setSize(a, b); A.rg.setSize(a, b); A.yeniYans = true; } A.cam.aspect = w / h; A.cam.updateProjectionMatrix(); if (A.mode === 'doll') orbitKur(); A.dirty = 8; }

// ---------- Arayüz ----------
function buildUI() {
  const li = l => ROOMS.filter(r => r.l === l).map(r => `<button data-oda="${r.id}" class="${r.sub ? 'sub' : ''}"><span>${r.ad}</span>${r.m2 ? `<em>${r.m2} m²</em>` : ''}</button>`).join(''); $('#odalar').innerHTML = `<h2>Giriş katı</h2>${li(0)}<h2>Üst kat</h2>${li(1)}`;
  document.querySelectorAll('[data-oda]').forEach(b => { b.onclick = () => { goRoom(ROOMS.find(r => r.id === b.dataset.oda)); panel(false); }; });
  const panel = v => { document.body.classList.toggle('panel', v); $('#liste').setAttribute('aria-expanded', v); }; $('#liste').onclick = () => panel(!document.body.classList.contains('panel')); panel(false); addEventListener('pointerdown', e => { if (document.body.classList.contains('panel') && !e.target.closest('#sag')) panel(false); });
  document.querySelectorAll('button[data-mode]').forEach(b => { b.onclick = () => modGit(b.dataset.mode); }); $('#tur').onclick = $('#ttekrar').onclick = () => startTour(); $('#tbit').onclick = stopTour; $('#tdur').onclick = () => duraklat(); $('#tgeri').onclick = () => durakGit(-1); $('#tileri').onclick = () => durakGit(1); $('#tgez').onclick = () => { stopTour(); goRoom(KATBAS(0)); }; konumKur(); document.querySelectorAll('[data-ses]').forEach(b => { b.onclick = () => SES.degistir(); }); SES.seviye();
  document.querySelectorAll('[data-kat]').forEach(b => { b.onclick = () => { if (innerWidth < 760 || innerHeight < 500) panel(false); if (A.mode === 'walk') return goRoom(KATBAS(+b.dataset.kat)); katSec(+b.dataset.kat); }; });
  $('#vakit').innerHTML = DURAK.map(([a, t]) => `<button data-vakit="${t}" aria-pressed="false">${a}</button>`).join(''); document.querySelectorAll('[data-vakit]').forEach(b => { b.onclick = () => { A.surukle = false; A.todT = +b.dataset.vakit; }; });
  const gs = $('#gun'); gs.oninput = () => { A.surukle = true; A.todT = gs.value / 1000; clearTimeout(A.sbt); A.sbt = setTimeout(() => { A.surukle = false; }, 400); };
  $('#kalite').onclick = e => { A.hq = A.hq === false; A.lock = true; e.currentTarget.setAttribute('aria-pressed', A.hq); A.dirty = 8; }; $('#gizle').onclick = () => document.body.classList.add('temiz'); $('#goster').onclick = () => document.body.classList.remove('temiz');
}
function bindInput() {
  const c = $('#c'), P = new Map(); let mv = 0, pd = 0;
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') document.body.classList.add('dokun'); P.set(e.pointerId, [e.clientX, e.clientY]); if (A.suz && P.size < 2) { A.suz.iz = 1; /* süzülüş sürerken dokunuş beklenir */ } mv = P.size > 1 ? 99 : 0; pd = 0; if (innerWidth < 760 || innerHeight < 500) { document.body.classList.remove('panel'); $('#liste').setAttribute('aria-expanded', false); } $('#ipucu')?.classList.add('off'); });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) { if (A.mode === 'site' && e.pointerType === 'mouse') siteGezin(e); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; mv += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom(pd / d); pd = d; return; } pd = 0;
    if (A.mode === 'site') { if (!A.ucus) siteSurukle(dx, dy); return; } if (A.mode === 'doll') { if (A.fin?.faz === 1 || A.kalk) return; if (A.katG) A.katG.el = 1; A.orb.a -= dx * .006; A.orb.e = clamp(A.orb.e + dy * .005, .3, 1.5); } else { if (A.fin || A.ucus || A.suz) return; if (A.tour && mv > 6 && !A.tour.dur) duraklat(true); if (!A.tour || A.tour.dur) { const k = A.cam.fov / innerHeight * PI / 180 * 1.25; A.yaw += dx * k; A.pitch = clamp(A.pitch + dy * k, -1.3, 1.3); } } A.dirty = 4; });
  const up = e => { if (!P.delete(e.pointerId)) return; pd = 0; if (mv < (e.pointerType === 'touch' ? 14 : 6) && e.type === 'pointerup') { if (A.mode === 'walk') walkTo(e); else if (A.mode === 'site') siteTikla(e); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  const zoom = (k, e) => { if (A.ucus || A.kalk || A.suz) return; if (A.mode === 'site') siteYaklas(k, e); else if (A.mode === 'doll') { A.yak = null; if (A.katG) A.katG.r = 1; A.orb.r = clamp(A.orb.r * k, 5, 60); } else A.fov = clamp(A.fov * k, 38, 80); A.dirty = 4; }; c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -160, 160) * (A.mode === 'site' ? .0015 : .0011)), e); }, { passive: false });
  cubukKur();
  addEventListener('keydown', e => { if (!A.basladi) { if (e.key === 'Enter' && e.target === document.body) basla(); return; } if (e.target.id === 'gun' && /^(Arrow|Home|End|Page)/.test(e.code)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyM') SES.degistir(); if (e.code === 'Space' && A.tour) { e.preventDefault(); e.target.blur?.(); return duraklat(); } if (e.code === 'KeyG') { const n = DURAK.findIndex(d => d[1] > A.todT + .02); A.todT = DURAK[Math.max(0, n)][1]; } if (e.key === 'Escape') { if (document.body.classList.contains('konumda')) return konumAc(false); if (A.mode === 'site' && !A.tour && !A.ucus && document.body.classList.contains('yerde')) return siteOdak(null); document.body.classList.remove('temiz'); stopTour(); } if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { if ((A.tour || A.fin) && !/^Shift/.test(e.code)) { if (A.fin) return; stopTour(); } if (A.mode === 'walk' && !A.ucus) { if (A.suz && !/^Shift/.test(e.code)) { A.gy = A.pos.y > 3 ? F2 : 0; if (Math.abs(A.pos.y - EYE - A.gy) > .05) return; A.suz = null; A.fov = 68; } A.keys[e.code] = 1; if (/^Arrow/.test(e.code)) e.preventDefault(); } } }); addEventListener('keyup', e => { delete A.keys[e.code]; }); addEventListener('blur', () => { A.keys = {}; A.cubuk = null; });
}
// ---------- Telefon: sol başparmakla yürüme çubuğu ----------
function cubukKur() {
  const c = $('#cubuk'), t = c.firstElementChild; let id = null;
  const oku = e => { const b = c.getBoundingClientRect(), R = b.width / 2 - 14; let x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } t.style.transform = `translate(${x * R}px,${y * R}px)`; const m = Math.min(1, L), g = m < .14 ? 0 : (m - .14) / .86; A.cubuk = g ? { x: x / m * g, y: y / m * g } : null; A.dirty = 4; };
  const birak = e => { if (e.pointerId !== id) return; id = null; A.cubuk = null; t.style.transform = ''; };
  c.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; c.setPointerCapture(id); e.preventDefault(); $('#ipucu')?.classList.add('off'); oku(e); }); c.addEventListener('pointermove', e => { if (e.pointerId === id) oku(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, birak); c.addEventListener('contextmenu', e => e.preventDefault());
}
// ---------- Karşılama ----------
const TELEFON = () => matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 620; const KATBAS = k => ROOMS.find(r => r.id === (k ? 'hol' : 'salon'));
function karsila() { if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('dokun'); $('#basla').onclick = basla; }
// Başlat: yazılar ve örtü aynı görüntünün üstünden çekilir; görüntü hiç kararmaz, denetimler en son belirir
function basla() {
  if (!A.ready || A.basladi) return; const L = $('#load'), B = document.body, ip = $('#ipucu'); A.basladi = true; L.inert = true; SES.hazirla(); B.classList.add('cikis');
  if (A.mode === 'walk') itme(.75, 3.4); setTimeout(() => { B.classList.remove('karsi'); }, 450); setTimeout(() => { L.remove(); B.classList.remove('cikis'); }, 1000);
  if (B.classList.contains('dokun')) ip.textContent = 'Bakmak için sürükleyin, yürümek için soldaki çubuğu kullanın ya da zemine dokunun'; setTimeout(() => ip.classList.add('off'), 10000); hash(); A.dirty = 8;
}
function walkTo(e) {
  if (A.tour || A.fin || A.suz || A.ucus) return; const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), A.cam); r.far = 12; const h = r.intersectObjects([A.shell.low, A.shell.up, A.bahceZ], true).find(q => q.object.visible && !/Glass|metal/.test(q.object.userData.role)); if (!h) return;
  if (h.face.normal.y > .9 || h.distance > 1.2) { const k = h.face.normal.y > .9 ? 1 : 1 - .6 / h.distance; A.go = { x: lerp(A.pos.x, h.point.x, k), z: lerp(A.pos.z, h.point.z, k), t: 6 }; if (A.pos.y < 3 && (A.pos.z > 8) !== (A.go.z > 8)) { const d = A.pos.z > 8 ? 1 : -1; A.go = { x: 8.48, z: 8 + d * .55, t: 6, n: { x: 8.48, z: 8 - d * .6, t: 4, n: A.go } }; } /* bahçeye kapıdan geçilir */ A.dirty = 6; }
}
init().catch(e => { console.error(e); document.body.classList.add('hata'); $('#ltxt').textContent = 'Tur açılamadı: ' + e.message + '. Tarayıcınızda WebGL 2 ve internet bağlantısı gerekir.'; });
