// ---------- Rehberli tur: salondan başlar, bahçeye çıkıp döner, bütün odaları gezer, maket görünümünde biter ----------
// [x, y, z,  bakış x, y, z,  durak]   durak: [oda, süre (sn), başlık, alan, öne çıkan özellik, bakış kayması]
const ROTA = [
  [8.2, 1.6, 6.6, 10.7, 1.05, 3.4, ['salon', 6, 'Salon ve Mutfak', '60,00 m²', 'Bahçeye bakan üç pencereli, mutfakla birleşen yaşam alanı', .12]],
  [8.46, 1.6, 7.5, 8.6, 1.4, 12], [8.48, 1.6, 8.5, 9.2, 1.3, 14], [9.0, 1.6, 11.0, 10.4, 1.3, 16], [10.9, 1.6, 13.0, 7.0, 1.7, 7.6, ['bahce', 6.5, 'Bahçe', 'Salona açılır', 'Ahşap terası, yemek masası ve oturma köşesiyle eve özel bahçe', .12]],
  [8.7, 1.6, 10.8, 8.5, 1.5, 4], [8.48, 1.6, 8.2, 9.4, 1.2, 3.4],
  [8.1, 1.6, 5.1, 11.6, 1.0, 4.4], [8.0, 1.6, 3.5, 12.4, 1.0, 5.5, ['salon', 5, 'Oturma alanı', '60,00 m² salonda', 'Mermer televizyon duvarı ve gizli aydınlatmalı asma tavan', .14]],
  [8.25, 1.6, 4.4, 7.0, .9, 6.4, ['yemek', 5, 'Yemek alanı', '60,00 m² salonda', 'Mutfakla pencere arasında altı kişilik masa', .12]],
  [6.85, 1.6, 4.62, 4.3, 1.0, 6.0], [5.75, 1.6, 4.95, 3.9, 1.15, 6.25, ['mutfak', 5.5, 'Mutfak', '60,00 m² salonda', 'L tezgâh, ankastre cihazlar ve tavana kadar dolap', .16]],
  [6.45, 1.6, 4.72, 6.2, 1.3, 3.1], [6.7, 1.6, 3.3, 4.8, 1.3, 2.6], [4.95, 1.6, 2.95, 4.6, 1.2, 1], [4.78, 1.6, 2.12, 4.45, 1.1, .5, ['wc', 4.5, 'Misafir WC', '5,00 m²', 'Girişe yakın, yatak odalarından bağımsız', -.08]],
  [4.72, 1.6, 2.85, 3.4, 1.3, 3.1], [4.15, 1.6, 3.1, 1.7, 1.1, 5.2], [3.02, 1.6, 3.4, 1.2, .85, 6.1, ['oda3', 5.5, 'Ebeveyn Yatak Odası', '16,00 m²', 'Giriş katında, kendi banyosu olan yatak odası', .14]],
  [2.9, 1.6, 3.15, 2.7, 1.15, .6], [2.75, 1.6, 2.02, 1.6, 1.05, .7, ['banyo4', 4.5, 'Ebeveyn Banyo', '6,00 m²', 'Yalnızca bu odaya açılan, duşlu özel banyo', .1]],
  [2.9, 1.6, 3.1, 4.5, 1.35, 3.1], [4.5, 1.6, 3.1, 9, 1.3, 3.2], [7.6, 1.6, 2.75, 11.6, 1.5, 2.1], [10.05, 1.6, 2.12, 12.3, 1.75, 2.0], [11.0, 1.93, 2.12, 12.8, 2.5, 1.75], [11.95, 2.55, 2.08, 12.7, 3.3, .9], [12.5, 3.12, 1.5, 11.6, 3.85, .6], [12.1, 3.75, .95, 10.2, 4.3, 1.1], [11.3, 4.36, .94, 9.4, 4.3, 1.4],
  [10.7, 4.6, 1.3, 8.9, 4.1, 1.05, ['camasir', 4.5, 'Çamaşır Odası', '3,00 m²', 'Üst katta, makineler için ayrılmış kapaklı bölüm', 0]],
  [10.0, 4.6, 2.82, 5.5, 4.2, 2.95, ['hol', 4.5, 'Hol', '12,00 m²', 'Üst kattaki dört yatak odasını ve banyoyu bağlar', -.06]],
  [10.7, 4.6, 3.15, 11.3, 4.0, 6], [10.72, 4.6, 4.2, 12.1, 3.85, 5.9, ['oda9', 5, 'Yatak Odası 5', '13,00 m²', 'Duvar içine yerleşen kitaplık nişi ve çalışma köşesi', -.16]],
  [10.6, 4.6, 2.98, 8, 4.25, 2.9], [7.65, 4.6, 2.9, 7.2, 4.15, .6], [7.3, 4.6, 1.78, 7.0, 4.1, .4, ['banyo10', 4.5, 'Banyo', '5,00 m²', 'Hole açılan, üst katın ortak banyosu', -.14]],
  [7.6, 4.6, 2.95, 8.4, 4.0, 6], [7.62, 4.6, 4.15, 9.2, 3.85, 6, ['oda8', 5, 'Yatak Odası 4', '12,00 m²', 'Çocuk odası düzeni ve geniş bahçe penceresi', .14]],
  [7.2, 4.6, 2.96, 5.8, 4.2, 4], [6.2, 4.6, 2.95, 5.4, 4.0, 6], [6.25, 4.6, 4.1, 4.6, 3.85, 6, ['oda7', 5, 'Yatak Odası 3', '13,00 m²', 'Duvar boyunca ışıklı kitaplık ve çalışma masası', -.16]],
  [5.6, 4.6, 2.96, 3.2, 4.25, 2.95], [2.98, 4.6, 3.02, 1.35, 3.85, 5.8, ['oda5', 5.5, 'Yatak Odası 2', '22,00 m²', 'Giyinme bölümü ve özel banyosuyla evin en büyük yatak odası', .16]],
  [2.45, 4.6, 2.35, 4.2, 4.2, 1.2], [2.9, 4.6, 1.65, 4.8, 4.05, .85], [3.55, 4.6, 1.72, 4.9, 4.05, .85, ['banyo6', 4.5, 'Yatak Odası 2 Banyo', '5,00 m²', 'Bu odaya özel, duşlu banyo', -.1]],
  [2.6, 4.6, 1.75, 2.0, 4.15, 5], [2.5, 4.6, 3.7, 2.35, 4.2, 9],
];
const DURAKLAR = ROTA.flatMap((k, i) => k[6] ? [{ i, d: k[6] }] : []);

// Durağı durağa bağlayan bölümler: yol uzunluğuna göre sabit, yavaş tempo; başta ve sonda yumuşak hızlanma
function turHazirla() {
  const eg = new THREE.CatmullRomCurve3(ROTA.map(k => V3(k[0], k[1], k[2])), false, 'centripetal'), n = ROTA.length - 1, N = 40, cum = [0], p = V3(), q = eg.getPoint(0); for (let j = 1; j <= n * N; j++) { eg.getPoint(j / (n * N), p); cum.push(cum[j - 1] + p.distanceTo(q)); q.copy(p); }
  const bas = DURAKLAR.map(d => d.i); if (bas[bas.length - 1] !== n) bas.push(n); const bol = []; for (let s = 0; s < bas.length - 1; s++) { const a = bas[s] * N, b = bas[s + 1] * N, L = cum[b] - cum[a]; let don = 0, o = null; for (let i = bas[s]; i <= bas[s + 1]; i++) { const k = ROTA[i], y = Math.atan2(k[3] - k[0], k[5] - k[2]); if (o !== null) don += Math.abs(Math.atan2(Math.sin(y - o), Math.cos(y - o))); o = y; } bol.push({ a, b, L, T: Math.max(L / .78 + 1.2, don / .62 + 1, 2.8) }); }
  return { eg, n, N, cum, bol, aim: ROTA.map(k => V3(k[3], k[4], k[5])) };
}
const yumusak = (x, T) => { const r = Math.min(.45, 1.3 / T), v = 1 / (1 - r); return x < r ? v * x * x / (2 * r) : x > 1 - r ? 1 - v * (1 - x) ** 2 / (2 * r) : v * (x - r / 2); };

function startTour(at = 0) { // yalnız dairenin içinden ya da maketinden başlar
  if (A.mode === 'site' || A.ucus) return; gecis(.9, true); A.suz = A.kalk = A.katG = A.fin = null; setMode('walk', true); document.body.classList.remove('temiz', 'bitti'); document.body.classList.add('turda'); $('#ipucu')?.classList.add('off'); A.still = false; A.go = null; A.keys = {};
  A.turV ??= turHazirla(); A.tour = { s: at, t: 0, hold: 0, dur: false }; durakKur(at, true); if (SES.acik) SES.baslat(); else SES.seviye(); duraklat(false);
}
function durakKur(s, akis) { // kamerayı doğrudan bir durağa yerleştirir
  if (A.mode !== 'walk') setMode('walk', true); A.ucus = null; const k = ROTA[DURAKLAR[s].i], t = A.tour; t.s = s; t.t = 0; t.hold = k[6][1]; t.kal = t.hold; A.pos.set(k[0], k[1], k[2]); look(k[3], k[4], k[5]); t.yaw = A.yaw; t.pitch = A.pitch; A.px = A.pos.x; A.pz = A.pos.z; t.hiz = 1; if (!akis) { pozSifir(); itme(.4, 2.2); } clearTimeout(A.kartZ); A.kartZ = setTimeout(() => { if (A.tour === t) kart(t.s); }, 420); DOORS.forEach(d => { d.want = 0; }); snapDoors();
}
function durakGit(yon) { const t = A.tour; if (!t) return; const s = A.ucus ? 0 : t.s + yon; if (s >= DURAKLAR.length) return finalBaslat(); if (yon > 0 && !A.ucus && t.hiz !== 3) { duraklat(false); t.hiz = 3; if (t.hold > 0) { t.hold = 0; t.t = 0; } return $('#kart').classList.remove('on'); } /* ileri: kamera sonraki odaya hızlanarak yürür, ikinci basışta doğrudan geçer */ gecis(.95); $('#kart').classList.remove('on'); durakKur(Math.max(0, s)); duraklat(false); }
function duraklat(v) { if (!A.tour) return; A.tour.dur = v ?? !A.tour.dur; const b = $('#tdur'); b.setAttribute('aria-pressed', A.tour.dur); b.title = A.tour.dur ? 'Devam et (boşluk tuşu)' : 'Duraklat (boşluk tuşu)'; b.querySelector('span').textContent = A.tour.dur ? 'Devam et' : 'Duraklat'; b.querySelector('path').setAttribute('d', A.tour.dur ? 'M8 5l11 7-11 7z' : 'M8 5v14M16 5v14'); }
function stopTour() {
  const f = A.fin; if (!A.tour && !f) return; A.tour = null; A.fin = null; if (A.ucus) { if (A.mode === 'walk') { gecis(.8); setMode('site', true); } A.ucus = null; siteKur(); } kart(-1); document.body.classList.remove('turda', 'bitti'); SES.bitir();
  if (f) { if (A.mode === 'doll') { gecis(.9); A.ayr = A.floor === 2 ? 1 : 0; orbitKur(); } } else if (A.mode === 'walk') A.gy = A.pos.y > 4.2 ? F2 : A.pos.y < 1.75 ? 0 : A.pos.y - EYE; A.dirty = 12;
}
function kart(s) {
  const k = $('#kart'); if (s < 0) { k.classList.remove('on'); return; } const son = s >= DURAKLAR.length, [, , ad, m2, oz] = s === 'hava' ? [0, 0, PROJE.ad, PROJE.yer, 'İki blok, açık havuz, spor ve oyun alanları aynı bahçede'] : son ? [0, 0, 'Evin tamamı', '172,00 m² kapalı alan, brüt 230,00 m²', '5+1 dubleks bahçe: giriş katı, üst kat ve bahçe bir arada'] : DURAKLAR[s].d;
  $('#kad').textContent = ad; const b = m2.match(/^([\d,]+ m²)(.*)$/) ?? [0, '', m2]; $('#km2').innerHTML = `<b>${b[1]}</b>${b[2]}`; $('#koz').textContent = oz; $('#ksira').textContent = s === 'hava' ? '' : son ? 'Tur tamamlandı' : `${s + 1} / ${DURAKLAR.length}`; k.classList.add('on');
  $('#tilerle').style.transform = `scaleX(${son ? 1 : s === 'hava' ? 0 : Math.min(1, (s + 1) / (DURAKLAR.length + 1))})`;
}
const aciFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function stepTour(dt) {
  const t = A.tour, V = A.turV; if (t.dur || A.ucus) return; let ty, tp;
  if (t.hold > 0) { // durakta: kısa süre bekle, bakış çok yavaş kaysın
    t.hold -= dt; const u = 1 - clamp(t.hold / t.kal), e = u * u * (3 - 2 * u); ty = t.yaw + (DURAKLAR[t.s].d[5] ?? .1) * e; tp = t.pitch; if (t.hold <= 0) { t.t = 0; setTimeout(() => { if (A.tour === t && t.hold <= 0 && t.t > 0) $('#kart').classList.remove('on'); }, 500); }
  } else {
    const b = V.bol[t.s]; t.t += dt * (t.hiz ?? 1); const u = Math.min(1, t.t / b.T), s = V.cum[b.a] + b.L * yumusak(u, b.T); let lo = b.a, hi = b.b; while (hi - lo > 1) { const m = (lo + hi) >> 1; V.cum[m] <= s ? lo = m : hi = m; } const j = lo + (s - V.cum[lo]) / Math.max(1e-6, V.cum[hi] - V.cum[lo]), g = Math.min(j / V.N, V.n - 1e-4), i = Math.floor(g), f = g - i, e = f * f * (3 - 2 * f);
    V.eg.getPoint(Math.min(1, g / V.n), A.pos); const a0 = V.aim[i], a1 = V.aim[i + 1], yw = a => Math.atan2(A.pos.x - a.x, A.pos.z - a.z), pt = a => Math.atan2(a.y - A.pos.y, Math.max(.6, Math.hypot(a.x - A.pos.x, a.z - A.pos.z))); const y0 = yw(a0); ty = y0 + aciFark(yw(a1), y0) * e; tp = lerp(pt(a0), pt(a1), e);
    if (u > .8 && t.s + 1 < DURAKLAR.length && t.krt !== t.s + 1) { t.krt = t.s + 1; kart(t.s + 1); }
    if (u >= 1) { if (t.s + 1 >= DURAKLAR.length) return finalBaslat(); t.s++; const k = DURAKLAR[t.s].d; t.hold = t.kal = k[1]; const d = ROTA[DURAKLAR[t.s].i]; t.yaw = Math.atan2(d[0] - d[3], d[2] - d[5]); t.pitch = Math.atan2(d[4] - d[1], Math.hypot(d[3] - d[0], d[5] - d[2])); t.krt = t.s; t.hiz = 1; kart(t.s); ty = t.yaw; tp = t.pitch; }
  }
  // bakış yönü gecikmeli izlenir: ani dönüş olmaz
  t.w = lerp(t.w ?? 0, clamp(aciFark(ty, A.yaw) * 2.6 * (t.hiz > 1 ? 1.6 : 1), -1.25 * (t.hiz ?? 1), 1.25 * (t.hiz ?? 1)), 1 - Math.exp(-dt * 5 * (t.hiz ?? 1))); A.yaw += t.w * dt; A.pitch += (tp - A.pitch) * (1 - Math.exp(-dt * 2.4));
}

// ---------- Final: kamera yükselir, çatı açılır, üst kat kalkıp yana yerleşir ----------
function orbitKur() {
  const o = A.orb, as = innerWidth / innerHeight, dik = as < 1, tv = Math.tan(20 * PI / 180), kisa = innerHeight < 500; o.tx = 6.7; o.ty = A.floor === 2 ? 1 : A.floor * F2 + .6; A.dirty = 12;
  o.a = 0; o.e = .98; if (A.floor !== 2) { const g = A.floor; o.r = Math.max((g ? 6.2 : 9) / tv + (dik ? 4 : 0), 7.4 / (tv * as) + (g ? 4.5 : 5)); o.tz = (g ? 4.1 : 7) + (dik ? .5 : g ? .1 : 1.1); return; }
  o.tz = dik ? 7 : 6.6; o.r = dik ? Math.max(9.8 / (tv * as), 15.2 / tv) : Math.max(15.6 / (tv * as) + 3, 8.9 / tv + 2); o.tz += (dik ? (A.fin ? 135 : 8) : kisa ? 12 : A.fin ? 90 : 14) * 2 * o.r * tv / innerHeight / Math.sin(o.e); /* kartın üstünde kalsın */ if (!dik && kisa && !A.fin) o.r *= 1.08;
}
// Kat seçimi: kalan kat yerinde durur, öbürü yumuşakça belirir ya da silinir; ardından kamera yeni çerçeveye tek harekette süzülür
function katSec(f) {
  if (A.kalk || A.fin?.faz === 1 || f === A.floor && !A.katG) return; const o = A.orb, e = A.floor, al = () => ({ a: o.a, e: o.e, r: o.r, tx: o.tx, ty: o.ty, tz: o.tz }); if (f === e) return; gecis(.42, true); A.yak = null; A.fin = null; A.ayr = 1;
  const p0 = al(), k = f === 2 ? e : f, w = katKay(k).multiplyScalar(f === 2 ? 1 : e === 2 ? -1 : 0); p0.tx += w.x; p0.ty += w.y; p0.tz += w.z; // aynı nokta, yeni düzenin konumuyla
  A.floor = f; orbitKur(); const p1 = al(); if (e !== 2 && f !== 2) { p1.a = p0.a; p1.e = p0.e; } p1.a = p0.a + aciFark(p1.a, p0.a); Object.assign(o, p0); A.katG = { t: 0, sn: f !== 2 && e !== 2 ? 1.1 : 1.5, p0, p1 }; katDugme(); snapDoors();
}
function katAdim(dt) {
  const g = A.katG, o = A.orb; g.t += Math.min(dt, .05); const u = clamp((g.t - .3) / g.sn), s = u * u * u * (u * (u * 6 - 15) + 10), q = n => lerp(g.p0[n], g.p1[n], s); for (const n of ['tx', 'ty', 'tz']) o[n] = q(n); if (!g.r) o.r = Math.exp(lerp(Math.log(g.p0.r), Math.log(g.p1.r), s)); if (!g.el) { o.a = q('a'); o.e = q('e'); } A.dirty = Math.max(A.dirty, 4); if (u >= 1) A.katG = null;
}
// Katların makette kayma miktarı (dünya geometrisi değişmez, kamera kaydırılarak çizilir)
function katKay(k) { const e = smooth(0, 1, A.ayr ?? 0), dik = innerWidth < innerHeight, s = k ? 1 : -1; return dik ? V3(0, k ? -F2 * e + 1.5 * Math.sin(PI * e) : 0, -s * 6.15 * e) : V3(s * 7.45 * e, k ? -F2 * e + 1.5 * Math.sin(PI * e) : 0, 0); }
const ikiKat = () => A.mode === 'doll' && A.floor === 2;
function katGoster(k) { const s = A.shell, g = A.set.g; s.low.visible = s.kes0.visible = g[0].visible = A.bahce.visible = k === 0; s.slab.visible = s.up.visible = s.kes1.visible = g[1].visible = k === 1; for (const d of DOORS) d.pv.visible = d.level === k; }
function katlariCiz(fn) { const c = A.cam, p = c.position.clone(); for (const k of [0, 1]) { katGoster(k); c.position.copy(p).sub(katKay(k)); c.updateMatrixWorld(); fn(k); } c.position.copy(p); c.updateMatrixWorld(); }
function finalBaslat() {
  if (A.fin) return; if (!A.tour) return; const i = ROTA.length - 1; if (A.tour.s < DURAKLAR.length - 1 || A.tour.hold > 0) { const k = ROTA[i]; A.pos.set(k[0], k[1], k[2]); look(k[3], k[4], k[5]); }
  A.tour = null; $('#kart').classList.remove('on'); A.fin = { t: 0, faz: 0, yaw: A.yaw, pitch: A.pitch };
}
function stepFinal(dt) {
  const f = A.fin; f.t += dt; A.dirty = Math.max(A.dirty, 4);
  if (f.faz === 0) { const e = smooth(0, 2.2, f.t); A.pitch = lerp(f.pitch, -1.0, e); if (f.t > 2.2) { gecis(1.1); f.p0 = A.pos.clone(); f.l0 = A.pos.clone().add(V3(-Math.sin(A.yaw) * Math.cos(A.pitch), Math.sin(A.pitch), -Math.cos(A.yaw) * Math.cos(A.pitch)).multiplyScalar(1.9)); setMode('doll', true); A.floor = 2; A.ayr = 0; katDugme(); orbitKur(); f.faz = 1; f.t = 0; } return; }
  if (f.faz === 1) { A.ayr = clamp((f.t - 5.2) / 4.2); if (f.t > 9.6) { f.faz = 2; kart(DURAKLAR.length); document.body.classList.add('bitti'); SES.bitir(9); hash(); f.t = 0; } return; }
  if (!A.suruk) A.orb.a += dt * .05 * Math.cos(f.t * .16);
}
// Yükseliş boyunca kamera konumu; u: 0 oda içi, 1 maket bakışı
function finalKamera(hedef, bak) { const f = A.fin, u = smooth(0, 8.4, f.t), v = smooth(0, 7.2, f.t), m = f.p0.clone(); m.y += 9; const a = f.p0.clone().lerp(m, u), b = m.lerp(hedef, u); hedef.copy(a.lerp(b, u)); bak.lerpVectors(f.l0, bak.clone(), v); return lerp(innerWidth < innerHeight ? 78 : 68, 40, v); }
function katDugme() { document.querySelectorAll('[data-kat]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.kat === (A.mode === 'walk' ? A.kn : A.floor))); }
// Sinema kararması: görüntü siyahtan yumuşakça açılır
function karart(sn = 1.4) { $('#veil').animate([{ opacity: 1 }, { opacity: 1, offset: .12 }, { opacity: 0 }], { duration: sn * 1000, easing: 'cubic-bezier(.4,0,.3,1)' }); }
// Yeni görüntüye küçük bir ileri kayışla girilir; hareket kendi kendine söner
function itme(m = .35, sn = 1.8) { A.itme = { m, sn, t: 0 }; }
function itmeUygula(dt) { const q = A.itme; if (!q) return; q.t += dt; const u = Math.min(1, q.t / q.sn), k = q.m * Math.pow(1 - u, 3); if (u >= 1) A.itme = null; A.cam.position.x += Math.sin(A.yaw) * k; A.cam.position.z += Math.cos(A.yaw) * k; A.dirty = Math.max(A.dirty, 3); }
function pozSifir() { A.pozL = undefined; }
function katEtiket() { const on = ikiKat() && !A.katG && (A.ayr ?? 0) > .96; for (const k of [0, 1]) { const e = $('#et' + k); e.classList.toggle('on', on); if (!on) continue; const p = V3(6.7, k * F2 + 2.7, -.2).add(katKay(k)).project(A.cam); e.style.transform = `translate(-50%,-135%) translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`; } }
