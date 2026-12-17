// ---------- Site görünümü: bütün yerleşkeyi uzaktan gezme, yerlere yaklaşma, daireye uçuş ----------
const PU = z => 372 + (z - 8.03) / OL, PV = x => 988 - x / OL;
// Yerler: p bakılan nokta, a/e/r yaklaşınca kameranın açısı ve uzaklığı, R tıklama yarıçapı (m); ust: yalnızca o yere yaklaşınca görünen alt yer
const yerde = (u, v, y) => [SX(v), KOT + y, SZ(u)];
const YERLER = [
  { ad: 'Açık havuz', p: yerde(900, 768, .8), a: -1.75, e: .3, r: 40, R: 17, y: 3 }, { ad: 'Ateş çukuru', p: yerde(926, 885, .5), a: .5, e: .42, r: 11, R: 5, y: 1.8, ust: 'Açık havuz' }, { ad: 'Havuz barı', p: yerde(822, 936, 1.5), a: .62, e: .2, r: 13, R: 6, y: 4.2, ust: 'Açık havuz' },
  { ad: 'Çocuk havuzu', p: yerde(1185, 715, .2), a: .3, e: .48, r: 24, R: 11, y: 3.6 }, { ad: 'Oyun alanı', p: yerde(1338, 825, 0), a: 1.15, e: .46, r: 32, R: 13, y: 4 }, { ad: 'Yeme içme bahçesi', p: yerde(1215, 945, 0), a: .4, e: .42, r: 24, R: 10, y: 3 }, { ad: 'Spor alanları', p: yerde(1580, 690, -1), a: 1.25, e: .44, r: 50, R: 22, y: 3 },
];
const siteIlk = () => { const dik = innerWidth < innerHeight; return { a: -.84, e: dik ? .40 : .235, r: dik ? 265 : 168, p: [SX(660), 11, SZ(dik ? 610 : 850)] }; };
function siteKur() { const q = siteIlk(); A.yakin = 1.5; A.odak = null; yerSec(null); A.so = { a: q.a, e: q.e, r: q.r, hr: q.r, t: V3(...q.p) }; A.dirty = 12; }
function yerSec(y) { A.yer = y; if (!y?.daire && SEC.panel) { SEC.panel = null; daireSec(null); } document.body.classList.toggle('yerde', !!y); $('#bas p').textContent = y ? y.ad : PROJE.ad; }
// Seçilen yere süzülme: uzak yolda kamera önce hafifçe yükselir, sonra alçalıp yerin çevresine oturur
function siteOdak(y) {
  if (A.mode !== 'site' || A.ucus) return; if (!y?.uzak && A.rotaY) rotaSil(); const o = A.so, s = siteIlk(), q = y ?? s, dik = innerWidth < innerHeight; yerSec(y); if (y && !y.daire) { document.body.classList.remove('panel'); $('#liste').setAttribute('aria-expanded', false); } const t = V3(...q.p), yol = t.distanceTo(o.t), da = Math.atan2(Math.sin(q.a - o.a), Math.cos(q.a - o.a)), r = y && dik && !y.uzak ? q.r * 1.45 : q.r; A.odak = { a0: o.a, da, e0: o.e, e1: q.e, r0: o.r, r1: r, t0: o.t.clone(), t1: t, k: 0, sn: clamp(1.5 + yol * .012 + Math.abs(Math.log(r / o.r)) * .45 + Math.abs(da) * .3, 1.7, 3.6), kmb: Math.min(.5, yol / Math.max(30, r + o.r)) }; A.dirty = 6;
}
function odakAdim(dt) { const k = A.odak, o = A.so; k.k = Math.min(1, k.k + dt / k.sn); const s = yumusakGiris(k.k); o.a = k.a0 + k.da * s; o.e = lerp(k.e0, k.e1, s) + k.kmb * .35 * Math.sin(PI * s); o.r = o.hr = Math.exp(lerp(Math.log(k.r0), Math.log(k.r1), s)) * (1 + k.kmb * .7 * Math.sin(PI * s)); o.t.lerpVectors(k.t0, k.t1, smooth(0, 1, Math.min(1, s * 1.08))); if (k.k >= 1) A.odak = null; A.dirty = Math.max(A.dirty, 4); }
const enAz = r => lerp(.07, .66, smooth(420, 1500, r)); // yükseldikçe kamera şehre yukarıdan bakar
function siteSurukle(dx, dy) { const o = A.so; if (A.odak) { A.odak = null; o.hr = o.r; } o.a -= dx * .005; o.e = clamp(Math.max(o.e, enAz(o.r)) + dy * .004, .07, 1.5); A.dirty = 4; }
// Yaklaşma: imlecin altındaki yere doğru; uzaklaşırken görüş yavaşça siteye döner
function siteYaklas(k, e) {
  const o = A.so; if (A.odak) { A.odak = null; o.hr = o.r; } o.ht ??= o.t.clone(); const r0 = o.hr, s = siteIlk();
  o.hr = clamp(o.hr * (r0 > 400 ? Math.pow(k, 1.5) : k), Math.min(30, r0), Math.max(10500, r0)); const q = o.hr / r0; // tekerlekle 30 m'den yakına inilmez; daha yakını tıklayınca
  if (r0 > 420) { if (q < 1) o.ht.lerp(V3(...s.p), clamp((r0 - o.hr) / (r0 - 400))); if (A.yer && o.hr < 900) { yerSec(null); rotaSil(); } document.body.classList.toggle('yerde', !!A.yer); A.dirty = 4; return; } // şehirden inerken görüş siteye döner
  if (q < 1 && e && !A.yer?.daire) { const n = siteIsin(e), y = KOT + 1, t = (y - n.origin.y) / n.direction.y; if (t > 0 && t < 600) { const h = n.at(t, V3()); h.x = clamp(h.x, -38, 92); h.z = clamp(h.z, -10, 152); const d = h.sub(o.ht), L = d.length(), m = Math.min(L * (1 - q) * .9, o.hr * .1); if (L > .001) o.ht.addScaledVector(d, m / L); } } else if (q > 1 && o.hr > 60) { o.ht.lerp(V3(...s.p), clamp((q - 1) * .8)); if (A.yer && o.hr > 95) yerSec(null); } document.body.classList.toggle('yerde', !!A.yer || o.hr < 90); A.dirty = 4;
}
function siteYer(o, p, b, dt) {
  b.copy(o.t); const eY = Math.max(o.e, enAz(o.r)), d = V3(Math.sin(o.a) * Math.cos(eY), Math.sin(eY), Math.cos(o.a) * Math.cos(eY)); let r = o.r; if (r < 90) { const y = new THREE.Ray(o.t.clone(), d), h = V3(); for (const k of A.blokKutu ?? []) if (!k.containsPoint(o.t) && y.intersectBox(k, h)) r = Math.min(r, Math.max(4, h.distanceTo(o.t) - 1.2)); } // kamera binanın içine girmez
  if (dt !== undefined && o.re !== undefined) { o.re += (r - o.re) * (1 - Math.exp(-dt * (r < o.re ? 11 : 3.2))); o.re = Math.min(o.re, o.r); if (Math.abs(r - o.re) > .02) A.dirty = Math.max(A.dirty, 3); r = o.re; } else o.re = r; // engel kalkınca kamera yerine sıçramaz, süzülür
  p.copy(o.t).addScaledVector(d, r); const u = PU(p.z), v = PV(p.x); let z = 0; for (const [i, j] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]]) z += (haritada(u, v) ? kot(u + i, v + j) : tarlaKot(u + i, v + j)) / 5; let ym = r < 90 ? z + 1.5 : Math.max(4, z + 12); if (r >= 90 && r < 900) for (const q of A.komsuYer ?? []) { const d = Math.hypot(q[0] - u, q[1] - v) * OL; if (d < q[2] + 16) ym = Math.max(ym, tarlaKot(q[0], q[1]) + (q[3] + 5) * smooth(q[2] + 16, q[2] + 3, d)); } /* kamera komşu yapıların üstünden geçer */ if (platoda(u, v) && r < 90) ym = Math.max(ym, 1.7);
  if (dt !== undefined && o.ym !== undefined) { o.ym += (ym - o.ym) * (1 - Math.exp(-dt * (ym > o.ym ? 10 : 3))); if (Math.abs(ym - o.ym) > .02) A.dirty = Math.max(A.dirty, 3); ym = Math.max(o.ym, ym - .6); } o.ym = ym; p.y = Math.max(p.y, ym);
}
function siteKamera(dt) {
  const o = A.so, p = V3(), b = V3(), u = A.ucus; rotaAdim(dt);
  if (A.odak) { odakAdim(dt); o.ht = null; } else if (o.ht && o.t.distanceToSquared(o.ht) > 1e-4) { o.t.lerp(o.ht, 1 - Math.exp(-dt * 8)); A.dirty = Math.max(A.dirty, 3); } if (Math.abs(o.hr - o.r) > .01) { o.r += (o.hr - o.r) * (1 - Math.exp(-dt * 10)); A.dirty = Math.max(A.dirty, 3); }
  if (A.basladi && !u && A.dh > 2e-4 && !A.kam && !A.lock) { A.dh *= Math.exp(-dt * 1.6); o.a += dt * A.dh; A.dirty = Math.max(A.dirty, 3); } /* açılıştaki dönüş ani kesilmez */ if ((!A.basladi || u && !A.tour?.dur) && !A.kam) { A.don = A.canli || A.basladi ? Math.min(1, (A.don ?? 0) + dt / 3) : 0; A.dh = (A.basladi ? .03 : .012) * A.don * A.don; o.a += dt * A.dh; /* açılışta görsel ile sahne üst üste otursun diye dönüş geçişten sonra yavaşça başlar */ A.dirty = Math.max(A.dirty, 3); } siteYer(o, p, b, dt); A.yakin = o.r > 430 ? clamp((o.r - 430) * .012 + 1.5, 1.5, 40) : clamp(o.r * .02, .12, 1.5); A.cam.position.copy(p); A.cam.lookAt(b); setFov(40);
  { const h = !u && innerWidth < 760 && innerWidth < innerHeight && document.body.classList.contains('panel') ? .17 : 0; A.kayma ??= 0; if (Math.abs(h - A.kayma) > .0005) { A.kayma += (h - A.kayma) * (1 - Math.exp(-dt * 7)); A.dirty = Math.max(A.dirty, 3); } else A.kayma = h; } /* telefonda panel açılınca görüntü yukarı kayar, daire noktası panelin üstünde kalır */
  if (u && !A.tour?.dur) { u.t += dt; A.dirty = Math.max(A.dirty, 4); if (u.t > u.bek) ucusKur(u, p, b); }
}
const yumusakGiris = k => k * k * k * (k * (k * 6 - 15) + 10);
// Uçuş: tek bir eğri boyunca site ile dairenin içi arasında kesintisiz gidilir; hız kalan yolla orantılıdır. yon 1: içeri, -1: dışarı
function ucusBaslat(bek = 0, bitti = null) { if (A.mode !== 'site') setMode('site', true); A.daire ??= DAIRELER[0]; A.odak = null; A.ucus = { t: 0, bek, yon: 1, bitti }; daireSec(null); if (!A.tour) document.body.classList.add('girer'); if (A.tour) { clearTimeout(A.kartZ); const t = A.tour; A.kartZ = setTimeout(() => { if (A.tour === t && A.ucus && !A.ucus.bas) kart('hava'); }, 700); } }
function ucusKur(u, p, b) {
  const D = A.daire, T = !!A.tour, yol = (T ? D.bahceGiris : D.giris).map(q => V3(...q)), L0 = p.distanceTo(yol[0]); while (yol.length > 4 && p.distanceTo(yol[1]) < L0 * .9 && L0 < 40) yol.shift(); if (p.distanceTo(yol[0]) > 25) yol.unshift(p.clone().lerp(yol[0], .5).add(V3(0, Math.min(9, L0 * .06), 0)));
  u.c = new THREE.CatmullRomCurve3([p.clone(), ...yol], false, 'centripetal'); u.c.arcLengthDivisions = 500; u.L = u.c.getLength(); u.b = [b.clone(), V3(...(T ? D.bahceBak : D.kapi)), V3(...(T ? D.bahceBak : D.bak))]; u.sn = 4.3 + Math.min(1.3, u.L / 150); u.t = 0; u.bas = true; $('#kart').classList.remove('on');
}
function ucusCik() { // içeriden dışarı: aynı yol tersine izlenir
  const D = A.daire ??= DAIRELER[0], q = siteIlk(), p = V3(), b = V3(), c = A.cam, y0 = c.position.clone(), q0 = c.quaternion.clone(), f0 = c.fov; siteKur(); siteYer(A.so, p, b); const u = A.ucus = { t: 0, bek: 0, yon: -1 }; ucusKur(u, p, b); u.sn = 4.8; u.p0 = y0.sub(u.c.getPointAt(1)); u.q0 = q0; u.f0 = f0; document.body.classList.add('girer');
}
function ucusAdim(dt) {
  const u = A.ucus, c = A.cam; if (!A.tour?.dur) u.t += dt; A.dirty = Math.max(A.dirty, 5); const k = Math.min(1, u.t / u.sn), w0 = lerp(yumusakGiris(k), smooth(0, 1, k), .55), w = u.yon > 0 ? w0 : 1 - w0, a = 7, kal = (u.L + a) * Math.exp(-Math.log((u.L + a) / a) * w) - a, s = clamp(1 - kal / u.L), dik = innerWidth < innerHeight, f1 = dik ? Math.min(88, 68 * 1.147) : 68;
  u.c.getPointAt(s, c.position); const b = u.b[0].clone().lerp(u.b[1], smooth(.04, .62, w)).lerp(u.b[2], smooth(.80, 1, w)); let f = lerp(40, f1, smooth(.45, .95, w)); c.lookAt(b);
  if (u.yon < 0) { const e = 1 - smooth(0, .3, k); c.position.addScaledVector(u.p0, e); c.quaternion.slerp(u.q0, e); f = lerp(f, u.f0, e); }
  const ic = kal < 36; /* gerçek iç mekân cephenin ardında hazır bekler; cephe camları yaklaştıkça çözülüp onu açığa çıkarır */ A.yuzK = ic ? smooth(10, 33, kal) : 1; if (ic !== (A.mode === 'walk')) { const so = A.so; setMode(ic ? 'walk' : 'site', true); A.so = so; A.aoK = 0; } A.pos.copy(c.position); A.yakin = clamp(kal * .03, .05, 1.5); setFov(f); u.kal = kal;
  if (k < 1) return; A.ucus = null; A.yuzK = 0; document.body.classList.remove('girer'); u.bitti?.(); if (u.yon < 0) return; const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); A.yaw = e.y; A.pitch = e.x; A.gy = 0; A.fov = 68; A.go = null; A.still = false; A.px = A.pos.x; A.pz = A.pos.z; A.itme = null; if (A.tour) durakKur(0, true);
}
// Yer etiketleri: plan üstündeki noktalar ekrana taşınır; tıklanınca o yere yaklaşılır
function siteEtiket() {
  const k = $('#yerler'), on = A.mode === 'site' && !A.ucus && A.basladi; k.classList.toggle('on', on); if (!on) return; const cam_ = etiketKam(); /* etiket bir kare geriden gelip titremesin */ const c = A.cam.position, uz = A.so.r, yak = uz < 560;
  [...DAIRELER.map(d => ({ p: [...d.etiket], d })), ...YERLER].forEach((q, i) => { const e = k.children[i], p = V3(q.p[0], q.d ? q.p[1] : q.p[1] + (q === ISIK.y ? q.y : .6), q.p[2]).project(cam_), nok = !q.d && yak && q !== A.yer && !A.yer?.daire && A.so.r < 420 && !(q.ust && A.so.r > 75) && !(A.yer && q.ust === undefined && A.yer.ust === q.ad), hd = yak && (q.d ? c.z > 9 && (document.body.classList.contains('panel') || A.yer?.daire === q.d) : q === ISIK.y || e.firstChild === document.activeElement && e.firstChild.matches(':focus-visible')), gor = (hd || nok) && p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; e.classList.toggle('gor', gor); if (!q.d) e.classList.toggle('nok', !hd); if (gor) e.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(2)}px,${((1 - p.y) / 2 * innerHeight).toFixed(2)}px)`; if (gor && q.d) { const b = e.firstChild, w = SEC.d === q.d ? 88 : 20, X = (p.x + 1) / 2 * innerWidth; b.style.left = (Math.max(w, Math.min(innerWidth - w, X)) - X).toFixed(1) + 'px'; } /* kart kenarda kesilmesin */ });
}
function konumKur() {
  const y = $('#yerler'); y.innerHTML = DAIRELER.map(d => `<div class="yer ev"><button data-daire="${d.id}" aria-label="${d.ad}, içeri gir"><span class="ust"><b>${d.ad}</b></span></button></div>`).join('') + YERLER.map(q => `<div class="yer"><button>${q.ad}</button><s></s></div>`).join('');
  [...y.children].forEach((e, i) => { const b = e.firstChild, d = DAIRELER[i]; if (d) { b.onpointerenter = q => { if (q.pointerType === 'mouse') { clearTimeout(SEC.z); SEC.kart = true; daireSec(d); } }; b.onpointerleave = q => { if (q.pointerType === 'mouse') { SEC.kart = false; if (!SEC.panel && !daireUstte(q)) daireSec(null); } }; b.onfocus = () => { if (b.matches(':focus-visible')) daireSec(d); }; b.onclick = () => { if (SEC.d === d) daireyeGir(d); else { SEC.panel = d; daireSec(d); } }; } else b.onclick = () => siteOdak(YERLER[i - DAIRELER.length]); }); dairePanel(); $('#geri').onclick = () => { SEC.panel = null; daireSec(null); rotaSil(); siteOdak(null); };
  gyerKur();
}
