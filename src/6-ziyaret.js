// ---------- Site görünümü: bütün yerleşkeyi uzaktan gezme, yerlere yaklaşma, daireye uçuş ----------
const PU = z => 372 + (z - 8.03) / OL, PV = x => 988 - x / OL;
// Yerler: p bakılan nokta, a/e/r yaklaşınca kameranın açısı ve uzaklığı, R tıklama yarıçapı (m); ust: yalnızca o yere yaklaşınca görünen alt yer
const yerde = (u, v, y) => [SX(v), KOT + y, SZ(u)];
const YERLER = [
  { ad: 'Açık havuz', p: yerde(900, 768, .8), a: -1.75, e: .3, r: 40, R: 17, y: 3 }, { ad: 'Ateş çukuru', p: yerde(917.6, 910, .5), a: -1.45, e: .5, r: 10.5, R: 6, y: 1.8, ust: 'Açık havuz' }, { ad: 'Havuz barı', p: yerde(793, 918, 1.5), a: .62, e: .2, r: 13, R: 6, y: 4.2, ust: 'Açık havuz' },
  { ad: 'Çocuk havuzu', p: yerde(1186, 735, 1.1), a: -1.35, e: .34, r: 19, R: 9, y: 3.6 }, { ad: 'Oyun alanı', p: yerde(1343, 830, 1), a: -1.2, e: .38, r: 27, R: 12, y: 4 }, { ad: 'Yeme içme bahçesi', p: yerde(1170, 930, 1), a: -1.1, e: .36, r: 25, R: 10, y: 4, ust: 'Açık havuz' }, { ad: 'Spor alanları', p: yerde(1640, 690, .8), a: -.95, e: .42, r: 48, R: 22, y: 4 },
];
const siteIlk = () => { const dik = innerWidth < innerHeight; return { a: -.84, e: dik ? .40 : .235, r: dik ? 265 : 168, p: [SX(660), 11, SZ(dik ? 610 : 850)] }; };
function siteKur() { const q = siteIlk(); A.yakin = 1.5; A.odak = null; yerSec(null); A.so = { a: q.a, e: q.e, r: q.r, hr: q.r, t: V3(...q.p) }; A.dirty = 12; }
function yerSec(y) { A.yer = y; if (!y?.daire && SEC.panel) { SEC.panel = null; daireSec(null); } document.body.classList.toggle('yerde', !!y); $('#bas p').textContent = y ? y.ad : PROJE.ad; }
// Seçilen yere süzülme: uzak yolda kamera önce hafifçe yükselir, sonra alçalıp yerin çevresine oturur
function siteOdak(y) {
  if (A.mode !== 'site' || A.ucus) return; const o = A.so, s = siteIlk(), q = y ?? s, dik = innerWidth < innerHeight; yerSec(y); if (y && !y.daire) { document.body.classList.remove('panel'); $('#liste').setAttribute('aria-expanded', false); } const t = V3(...q.p), yol = t.distanceTo(o.t), da = Math.atan2(Math.sin(q.a - o.a), Math.cos(q.a - o.a)), r = y && dik ? q.r * 1.45 : q.r; A.odak = { a0: o.a, da, e0: o.e, e1: q.e, r0: o.r, r1: r, t0: o.t.clone(), t1: t, k: 0, sn: clamp(1.5 + yol * .012 + Math.abs(Math.log(r / o.r)) * .45 + Math.abs(da) * .3, 1.7, 3.6), kmb: Math.min(.5, yol / Math.max(30, r + o.r)) }; A.dirty = 6;
}
function odakAdim(dt) { const k = A.odak, o = A.so; k.k = Math.min(1, k.k + dt / k.sn); const s = yumusakGiris(k.k); o.a = k.a0 + k.da * s; o.e = lerp(k.e0, k.e1, s) + k.kmb * .35 * Math.sin(PI * s); o.r = o.hr = Math.exp(lerp(Math.log(k.r0), Math.log(k.r1), s)) * (1 + k.kmb * .7 * Math.sin(PI * s)); o.t.lerpVectors(k.t0, k.t1, smooth(0, 1, Math.min(1, s * 1.08))); if (k.k >= 1) A.odak = null; A.dirty = Math.max(A.dirty, 4); }
function siteSurukle(dx, dy) { const o = A.so; if (A.odak) { A.odak = null; o.hr = o.r; } o.a -= dx * .005; o.e = clamp(o.e + dy * .004, .07, 1.5); A.dirty = 4; }
// Yaklaşma: imlecin altındaki yere doğru; uzaklaşırken görüş yavaşça siteye döner
function siteYaklas(k, e) {
  const o = A.so; if (A.yuksel) { if (k < 1) { if (A.yuksel.ac) konumAc(false); else { A.yuksel = null; siteOdak(null); A.odak.don = 1; } } return; } if (A.odak?.don) return; /* haritadan inerken tekerlek alçalmayı kesmez */ if (A.odak) { A.odak = null; o.hr = o.r; } o.ht ??= o.t.clone(); const r0 = o.hr, s = siteIlk();
  if (k > 1 && r0 >= 419) { A.uzak = (A.uzak ?? 0) + (k - 1); if (A.uzak > .2) { A.uzak = 0; A.yuksel = { t: 0, e0: o.e, r0: o.r }; yerSec(null); } return; } if (k < 1) A.uzak = 0; // en uzakta tekerlek sürerse kamera yükselip konum haritasına geçer
  o.hr = clamp(o.hr * k, Math.min(30, r0), 420); const q = o.hr / r0; // tekerlekle 30 m'den yakına inilmez; daha yakını tıklayınca
  if (q < 1 && e && !A.yer?.daire) { const n = siteIsin(e), y = KOT + 1, t = (y - n.origin.y) / n.direction.y; if (t > 0 && t < 600) { const h = n.at(t, V3()); h.x = clamp(h.x, -38, 92); h.z = clamp(h.z, -10, 152); const d = h.sub(o.ht), L = d.length(), m = Math.min(L * (1 - q) * .9, o.hr * .1); if (L > .001) o.ht.addScaledVector(d, m / L); } } else if (q > 1 && o.hr > 60) { o.ht.lerp(V3(...s.p), clamp((q - 1) * .8)); if (A.yer && o.hr > 95) yerSec(null); } document.body.classList.toggle('yerde', !!A.yer || o.hr < 90); A.dirty = 4;
}
function siteYer(o, p, b, dt) {
  b.copy(o.t); const d = V3(Math.sin(o.a) * Math.cos(o.e), Math.sin(o.e), Math.cos(o.a) * Math.cos(o.e)); let r = o.r; if (r < 90) { const y = new THREE.Ray(o.t.clone(), d), h = V3(); for (const k of A.blokKutu ?? []) if (!k.containsPoint(o.t) && y.intersectBox(k, h)) r = Math.min(r, Math.max(4, h.distanceTo(o.t) - 1.2)); } // kamera binanın içine girmez
  if (dt !== undefined && o.re !== undefined) { o.re += (r - o.re) * (1 - Math.exp(-dt * (r < o.re ? 11 : 3.2))); o.re = Math.min(o.re, o.r); if (Math.abs(r - o.re) > .02) A.dirty = Math.max(A.dirty, 3); r = o.re; } else o.re = r; // engel kalkınca kamera yerine sıçramaz, süzülür
  p.copy(o.t).addScaledVector(d, r); const u = PU(p.z), v = PV(p.x); let z = 0; for (const [i, j] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]]) z += kot(u + i, v + j) / 5; let ym = r < 90 ? z + 1.5 : 4; if (platoda(u, v) && r < 90) ym = Math.max(ym, 1.7);
  if (dt !== undefined && o.ym !== undefined) { o.ym += (ym - o.ym) * (1 - Math.exp(-dt * (ym > o.ym ? 10 : 3))); if (Math.abs(ym - o.ym) > .02) A.dirty = Math.max(A.dirty, 3); ym = Math.max(o.ym, ym - .6); } o.ym = ym; p.y = Math.max(p.y, ym);
}
function siteKamera(dt) {
  const o = A.so, p = V3(), b = V3(), u = A.ucus; if (A.yuksel) { const y = A.yuksel; y.t = Math.min(1, y.t + dt / 1.5); const s = yumusakGiris(y.t); o.e = lerp(y.e0, 1.42, s); o.r = o.hr = Math.exp(lerp(Math.log(y.r0), Math.log(1250), s)); if (y.t > .45 && !y.ac) { y.ac = 1; konumAc(true); } if (y.t >= 1) A.yuksel = null; A.dirty = Math.max(A.dirty, 4); }
  if (A.odak) { odakAdim(dt); o.ht = null; } else if (o.ht && o.t.distanceToSquared(o.ht) > 1e-4) { o.t.lerp(o.ht, 1 - Math.exp(-dt * 8)); A.dirty = Math.max(A.dirty, 3); } if (Math.abs(o.hr - o.r) > .01) { o.r += (o.hr - o.r) * (1 - Math.exp(-dt * 10)); A.dirty = Math.max(A.dirty, 3); }
  if (A.basladi && !u && A.dh > 2e-4 && !A.kam && !A.lock) { A.dh *= Math.exp(-dt * 1.6); o.a += dt * A.dh; A.dirty = Math.max(A.dirty, 3); } /* açılıştaki dönüş ani kesilmez */ if ((!A.basladi || u && !A.tour?.dur) && !A.kam) { A.don = A.canli || A.basladi ? Math.min(1, (A.don ?? 0) + dt / 3) : 0; A.dh = (A.basladi ? .03 : .012) * A.don * A.don; o.a += dt * A.dh; /* açılışta görsel ile sahne üst üste otursun diye dönüş geçişten sonra yavaşça başlar */ A.dirty = Math.max(A.dirty, 3); } siteYer(o, p, b, dt); A.yakin = clamp(o.r * .02, .12, 1.5); A.cam.position.copy(p); A.cam.lookAt(b); setFov(40);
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
  const ic = kal < 27; if (ic !== (A.mode === 'walk')) { const so = A.so; setMode(ic ? 'walk' : 'site', true); A.so = so; A.aoK = 0; } A.pos.copy(c.position); A.yakin = clamp(kal * .03, .05, 1.5); setFov(f); u.kal = kal;
  if (k < 1) return; A.ucus = null; document.body.classList.remove('girer'); u.bitti?.(); if (u.yon < 0) { hash(); return; } const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); A.yaw = e.y; A.pitch = e.x; A.gy = 0; A.fov = 68; A.go = null; A.still = false; A.px = A.pos.x; A.pz = A.pos.z; A.itme = null; if (A.tour) durakKur(0, true); else hash();
}
// Yer etiketleri: plan üstündeki noktalar ekrana taşınır; tıklanınca o yere yaklaşılır
function siteEtiket() {
  const k = $('#yerler'), on = A.mode === 'site' && !A.ucus && A.basladi; k.classList.toggle('on', on); if (!on) return; A.cam.updateMatrixWorld(); /* etiket bir kare geriden gelip titremesin */ const c = A.cam.position, uz = A.so.r;
  [...DAIRELER.map(d => ({ p: [...d.etiket], d })), ...YERLER].forEach((q, i) => { const e = k.children[i], p = V3(q.p[0], q.d ? q.p[1] : q.p[1] + q.y, q.p[2]).project(A.cam), hd = q.d ? c.z > 9 && (!A.yer || A.yer.daire || SEC.d === q.d) : !A.yer?.daire && q !== A.yer && (q.ust ? uz < 75 : !A.yer || uz > 24) && c.x < 62 && c.z > 5, gor = hd && p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; e.classList.toggle('gor', gor); if (gor) e.style.transform = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`; if (gor && q.d) { const b = e.firstChild, w = SEC.d === q.d ? 88 : 20, X = (p.x + 1) / 2 * innerWidth; b.style.left = (Math.max(w, Math.min(innerWidth - w, X)) - X).toFixed(1) + 'px'; } /* kart kenarda kesilmesin */ });
}
// ---------- Konum paneli: tanıtım kataloğundaki haritanın yeniden çizimi ----------
const OKUL = [['TED Denizli Koleji', '4-6', 'TED DENİZLİ KOLEJİ'], ['Bahçeşehir Koleji Denizli Kampüsü', '5-7'], ['Denizli Sınav Koleji', '5-7'], ['ODTÜ GV Özel Denizli Okulları', '5-7'], ['MBA Okulları Denizli Kampüsü', '6-8'], ['Pusulam Koleji', '6-8'], ['Bilnet Denizli Koleji', '10-12'], ['İSTEK Denizli Okulları', '10-12']], HASTA = [['Denizli Şehir Hastanesi', '5', 'DENİZLİ ŞEHİR HASTANESİ'], ['Denizli Acil Durum Hastanesi', '5'], ['Servergazi Devlet Hastanesi', '5', 'SERVERGAZİ DEVLET HASTANESİ'], ['Sağlık Hastanesi', '10', 'DENİZLİ ÖZEL SAĞLIK HASTANESİ']];
function konumKur() {
  const y = $('#yerler'); y.innerHTML = DAIRELER.map(d => `<div class="yer ev"><button data-daire="${d.id}" aria-label="${d.ad}, içeri gir"><span class="ust"><b>${d.ad}</b></span></button></div>`).join('') + YERLER.map(q => `<div class="yer"><button>${q.ad}</button></div>`).join('');
  [...y.children].forEach((e, i) => { const b = e.firstChild, d = DAIRELER[i]; if (d) { b.onpointerenter = q => { if (q.pointerType === 'mouse') { clearTimeout(SEC.z); SEC.kart = true; daireSec(d); } }; b.onpointerleave = q => { if (q.pointerType === 'mouse') { SEC.kart = false; if (!SEC.panel && !daireUstte(q)) daireSec(null); } }; b.onfocus = () => { if (b.matches(':focus-visible')) daireSec(d); }; b.onclick = () => { if (SEC.d === d) daireyeGir(d); else { SEC.panel = d; daireSec(d); } }; } else b.onclick = () => siteOdak(YERLER[i - DAIRELER.length]); }); dairePanel(); $('#geri').onclick = () => { SEC.panel = null; daireSec(null); siteOdak(null); };
  $('#harita').innerHTML = haritaSvg();
  const li = L => L.map(([ad, dk, h]) => `<li${h ? ` data-git="${h}"` : ''}><span>${ad}</span><em>${dk} dk</em></li>`).join(''); $('#okul').innerHTML = li(OKUL); $('#hasta').innerHTML = li(HASTA); $('#kadr').textContent = PROJE.adres; $('#ktel').innerHTML = PROJE.telefon.map(t => `<a href="tel:+90${t.replace(/\D/g, '').replace(/^0/, '')}">${t}</a>`).join(''); $('#kharita').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(PROJE.adres);
  document.querySelectorAll('#konum li[data-git]').forEach(e => { const g = document.querySelector(`.nk[data-yer="${e.dataset.git}"]`); e.onpointerenter = () => g?.classList.add('sec'); e.onpointerleave = () => g?.classList.remove('sec'); });
  $('#konumac').onclick = () => konumAc(true); $('#kkapat').onclick = () => konumAc(false); $('#konum').onclick = e => { if (e.target.id === 'konum') konumAc(false); }; konumYakin(); $('#ksite').onclick = () => { konumAc(false); modGit('site'); };
}
// Harita açıkken yakınlaşmak (tekerlek ya da iki parmak) haritayı kapatıp siteye indirir; kaydırılabilen liste önce başa döner
function konumYakin() {
  const k = $('#konum'); let t = 0, z = 0, m0 = 0; const acik = () => document.body.classList.contains('konumda'), ara = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  k.addEventListener('wheel', e => { if (!acik()) return; if (e.ctrlKey) e.preventDefault(); for (let q = e.target; !e.ctrlKey && q && q !== k; q = q.parentElement) if (q.scrollTop > 0) { t = 0; return; } const s = performance.now(); if (s - z > 400 || e.deltaY > 0) t = 0; z = s; t -= e.deltaY * (e.ctrlKey ? 6 : 1); if (t > 60) { t = 0; konumAc(false); } }, { passive: false });
  k.addEventListener('touchstart', e => { m0 = e.touches.length === 2 ? ara(e) : 0; }, { passive: true }); k.addEventListener('touchmove', e => { if (m0 && e.touches.length === 2 && ara(e) / m0 > 1.15) { m0 = 0; konumAc(false); } }, { passive: true });
}
function konumAc(v) { const k = $('#konum'); if (!v && A.mode === 'site' && A.so?.r > 430) { A.yuksel = null; siteOdak(null); if (A.odak) { A.odak.don = 1; A.odak.sn = 2; } } // haritadan dönüşte kamera siteye alçalır
  document.body.classList.toggle('konumda', v); k.inert = !v; A.keys = {}; if (v) { const h = $('#harita'); h.scrollLeft = h.scrollWidth * .32 - h.clientWidth / 2; $('#kkapat').focus({ preventScroll: true }); } else document.activeElement?.blur(); }
