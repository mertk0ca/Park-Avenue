// ---------- Daire seçimi: binanın üzerinde fareyle ya da panelden; seçilen daire ışıkla belirir ----------
const SEC = { d: null, w: 0, kart: false, panel: null, isin: null };
// Dairenin ve bahçesinin dış çizgisi ekranda tek parça çizilir: içi boş, ince fildişi hat ve yumuşak hale
function daireIsikKur() {
  const n = 8, g = new THREE.PlaneGeometry(2, 2), P = Array.from({ length: n + 1 }, () => new THREE.Vector3()); const m = new THREE.ShaderMaterial({ uniforms: { P: { value: P }, k: { value: 0 }, cz: { value: 0 }, kz: SKYU.kz, ek: { value: new THREE.Vector2(1, 1) }, o: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'void main(){ gl_Position = vec4( position.xy, 0., 1. ); }',
    fragmentShader: `uniform vec3 P[${n + 1}]; uniform float k, cz, kz, o; void main(){ vec2 p = gl_FragCoord.xy; float d = 1e5; for ( int i = 0; i < ${n}; i ++ ) { float L = P[i + 1].z - P[i].z; if ( L < 1e-5 || P[i].z > cz ) continue; vec2 a = P[i].xy, e = P[i + 1].xy - a, q = p - a; float t = clamp( dot( q, e ) / max( dot( e, e ), 1e-4 ), 0., min( 1., ( cz - P[i].z ) / L ) ); d = min( d, length( q - e * t ) ); } d /= o; if ( d > 26. ) discard; float a = ( 1. - smoothstep( .7, 1.7, d ) ) * 1.25 + exp( -d * .42 ) * .34 + exp( -d * .15 ) * .10; gl_FragColor = vec4( vec3( 1., .90, .72 ) * a * k * kz * ( 1. - smoothstep( 18., 26., d ) ), 1. ); }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 12; q.visible = false; q.userData = { noAO: true, golge: false }; SEC.isin = { q, P }; A.S.add(q);
}
// Köşeler: cephenin çevresi, sonra bahçe çitinin üstünden ön kenar; hat kapalı bir halka olur
function daireHat(d) { const [x0, , , x1, y1, z1] = d.kutu, z = d.on + .3, y = 1.38; return [[x0, y, z], [x0, y1, z], [x1, y1, z], [x1, y, z], [x1, y, z1], [x0, y, z1], [x0, y, z]]; }
function daireHatYaz() {
  const I = SEC.isin, H = daireHat(SEC.son), b = A.R.getDrawingBufferSize(new THREE.Vector2()), pr = A.cmp?.renderTarget1 ? A.cmp.renderTarget1.width / innerWidth : b.x / innerWidth, W = innerWidth * pr, Y = innerHeight * pr, v = new THREE.Vector4(); let s = 0; A.cam.updateMatrixWorld(); const L = H.map((q, i) => i ? Math.hypot(...q.map((t, j) => t - H[i - 1][j])) : 0), T = L.reduce((a, c) => a + c, 0);
  for (let i = 0; i < I.P.length; i++) { const j = Math.min(i, H.length - 1); if (i < H.length) s += L[i]; v.set(...H[j], 1).applyMatrix4(A.cam.matrixWorldInverse).applyMatrix4(A.cam.projectionMatrix); if (v.w < .1) return false; I.P[i].set((v.x / v.w + 1) / 2 * W, (v.y / v.w + 1) / 2 * Y, s / T); } I.q.material.uniforms.o.value = pr * clamp(innerWidth / 900, .8, 1.2); return true;
}
function daireSec(d) { if (d === SEC.d) return; SEC.d = d; if (d) { if (SEC.son !== d || SEC.w <= 0) SEC.cz = 0; SEC.son = d; } document.querySelectorAll('[data-daire]').forEach(e => e.classList.toggle('sec', e.dataset.daire === d?.id)); A.R.domElement.style.cursor = d && A.mode === 'site' ? 'pointer' : ''; A.dirty = Math.max(A.dirty, 4); }
function daireIsikAdim(dt) {
  isikAdim(dt);
  if (SEC.d && (A.mode !== 'site' || A.tour)) daireSec(null); const h = SEC.d ? 1 : 0; if (!SEC.isin || !h && SEC.w <= 0) return; SEC.w = h ? Math.min(1, SEC.w + dt * 5) : Math.max(0, SEC.w - dt * 6);
  const e = SEC.w * SEC.w * (3 - 2 * SEC.w), I = SEC.isin; SEC.cz = Math.min(1, (SEC.cz ?? 0) + dt / .75); I.q.visible = e > 0 && A.mode === 'site' && !A.ucus; I.q.material.uniforms.k.value = e; I.q.material.uniforms.cz.value = yumusakGiris(SEC.cz) + .001;
  if (SEC.son === DAIRELER[0] && A.yuzIw) { const a = A.yuzIw; for (let i = 0; i < a.count; i++) a.setZ(i, lerp(.02, -.085, smooth(i * .06, .55 + i * .06, e))); a.needsUpdate = true; } A.dirty = Math.max(A.dirty, 3); // pencereler sırayla yanar
}
const SI = { r: null }; function siteIsin(e) { const r = SI.r ??= new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), A.cam); return r.ray; }
function daireUstte(e) { if (A.cam.position.z < 9) return null; const r = siteIsin(e), p = V3(); for (const d of DAIRELER) { const [a, b, c, x, y, z] = d.kutu, m = clamp(A.cam.position.distanceTo(V3((a + x) / 2, (b + y) / 2, (c + z) / 2)) * .003, .1, .6); /* uzaktan da kolay yakalansın */ if (r.intersectBox(new THREE.Box3(V3(a - m, b - m, c - m), V3(x + m, y + m, d.on + .3 + m)), p) || r.intersectBox(new THREE.Box3(V3(a - m, b - m, d.on), V3(x + m, 1.4 + m, z + m)), p)) return d; } return null; }
function siteGezin(e) { if (A.ucus || !A.basladi || e.buttons) return; clearTimeout(SEC.z); const d = daireUstte(e); if (d) { SEC.panel = null; daireSec(d); } else if (SEC.d && !SEC.panel) { SEC.kart = false; daireSec(null); } isikSec(d ? null : yerUstte(e)); } // karta geçerken sönmesin
// Fare bir yerin üstündeyken yalnız onun adı görünür, kendisi de hafifçe aydınlanır
const ISIK = { y: null, k: 0 };
function yerUstte(e) {
  if (A.so.r > 560 || A.yer?.daire) return null; const r = siteIsin(e), o = r.origin, n = r.direction; let t = null; if (n.y < -.01) { t = (KOT - o.y) / n.y; const t0 = -o.y / n.y, x = o.x + n.x * t0, z = o.z + n.z * t0; if (platoda(PU(z), PV(x))) t = t0; } if (t === null || t > 600) return null; { const q = V3(); for (const k of A.blokKutu ?? []) if (r.intersectBox(k, q) && q.distanceTo(o) < t - 2) return null; }
  const x = o.x + n.x * t, z = o.z + n.z * t; let y = null, en = 1; for (const q of YERLER) { if (q === A.yer || q.ust && A.so.r > 75) continue; const k = Math.hypot(x - q.p[0], z - q.p[2]) / q.R; if (k < en && !(A.yer && q.ust === undefined && A.yer.ust === q.ad)) { en = k; y = q; } } return y;
}
function isikSec(y) { if (y === ISIK.y) return; ISIK.y = y; if (y) ISIK.son = y; if (y) isikMaske(y); if (!SEC.d) A.R.domElement.style.cursor = y ? 'pointer' : ''; A.dirty = Math.max(A.dirty, 4); }
function isikMaske(y) { // yerin plandaki biçimi: kırmızı kanal yumuşak dolgu, yeşil kanal ince kenar çizgisi
  const n = 512, c = ISIK.c ??= mkCanvas(n, n), g = c.getContext('2d', { willReadFrequently: true }), T = ([u, v]) => [(u - 380) / 1440 * n, (v - 330) / 850 * n], cm = (u, v, R, b = R) => Array.from({ length: 48 }, (_, i) => [u + R * Math.cos(i / 24 * PI), v + b * Math.sin(i / 24 * PI)]), dk = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  const P = { 'Açık havuz': () => [HAVUZSEKIL], 'Ateş çukuru': () => [cm(...ATES, 50)], 'Havuz barı': () => [cm(793, 918, 46)], 'Çocuk havuzu': () => [COCUKSEKIL, MINIK], 'Oyun alanı': () => [cm(1352, 890, 86), cm(1330, 742, 48)], 'Yeme içme bahçesi': () => [cm(1170, 925, 108, 76)], 'Spor alanları': () => [dk(1461, 603, 1543, 753), dk(1610, 546, 1780, 812)] }[y.ad]?.() ?? [];
  g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; const yol = () => { g.beginPath(); for (const q of P) { q.forEach((p, i) => i ? g.lineTo(...T(p)) : g.moveTo(...T(p))); g.closePath(); } }; g.lineJoin = 'round'; g.fillStyle = 'rgb(190,0,0)'; yol(); g.fill(); for (const [w, a] of [[9, 20], [6, 22], [3, 24]]) { g.lineWidth = w; g.strokeStyle = `rgb(${a},0,0)`; g.stroke(); } for (const [w, a] of [[7, 22], [4.5, 40], [1.8, 190]]) { g.lineWidth = w; g.strokeStyle = `rgb(0,${a},0)`; g.stroke(); }
  if (!ISIK.t) { const t = ISIK.t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; EV.pm = t; } ISIK.t.needsUpdate = true;
}
function isikAdim(dt) { if (ISIK.y && (A.mode !== 'site' || A.ucus || A.tour || A.odak && ISIK.y === A.yer)) isikSec(null); const h = ISIK.y ? 1 : 0; if (ISIK.k === h) return; ISIK.k = h ? Math.min(1, ISIK.k + dt * 4) : Math.max(0, ISIK.k - dt * 4); EV.pk = A.mode === 'site' ? smooth(0, 1, ISIK.k) : 0; A.dirty = Math.max(A.dirty, 3); }
function siteTikla(e) {
  if (A.ucus || !A.basladi) return; const d = daireUstte(e); if (d) { if (e.pointerType === 'mouse' || SEC.d === d) return daireyeGir(d); SEC.panel = d; return daireSec(d); }
  if (SEC.d) { SEC.panel = null; daireSec(null); } const y = yerUstte(e); if (y) { isikSec(y); siteOdak(y); } /* dokunuşta yer, görüş oraya süzülürken bir an parlar */
}
function daireyeGir(d) { if (A.ucus) return; A.daire = d; SEC.panel = null; SEC.kart = false; document.body.classList.remove('panel'); ucusBaslat(0); }
// Panel: bütün tipler grup grup; hazır olanlar seçilebilir, diğerleri yakında
function dairePanel() {
  $('#daireler').innerHTML = GRUPLAR.map(g => `<h2>${g.ad}</h2><div class="tip">${g.tipler.map(t => { const d = daireBul(g.id, t); return d ? `<button data-daire="${d.id}" class="var">${t}</button>` : `<span title="Yakında">${t}</span>`; }).join('')}</div>${DAIRELER.filter(d => d.grup === g.id).map(d => `<button class="satir" data-daire="${d.id}"><span><b>${d.tip}</b><small>${d.bilgi}</small></span><em>Göster</em></button>`).join('')}`).join('') + '<p>Soluk görünen tipler yakında eklenecek.</p>';
  document.querySelectorAll('#daireler [data-daire]').forEach(b => { const d = DAIRELER.find(q => q.id === b.dataset.daire); b.onpointerenter = e => { if (e.pointerType === 'mouse' && !A.ucus) { SEC.panel = d; daireSec(d); } }; b.onpointerleave = e => { if (e.pointerType === 'mouse' && SEC.panel === d && A.yer?.daire !== d) { SEC.panel = null; daireSec(null); } }; b.onclick = () => daireGoster(d); });
}
function daireGoster(d) { if (A.ucus) return; if (innerWidth < 760 || innerHeight < 500) { document.body.classList.remove('panel'); $('#liste').setAttribute('aria-expanded', false); } SEC.panel = d; daireSec(d); const [x0, , , x1, y1] = d.kutu; siteOdak({ ad: d.ad, p: [(x0 + x1) / 2, y1 * .55, d.on], ...d.bakis, daire: d }); }
