// ---------- Vaziyet planı: kuşbakışı görselden ölçülen site (u sağa, v aşağı; 1 birim = 9,87 cm) ----------
// Daire E Blok'un havuz cephesinde, merdiven kulesinin hemen solundadır. Dünya ekseni dairenindir: +z bahçeye, +x kuleye bakar.
const OL = .0987, SZ = u => 8.03 + (u - 372) * OL, SX = v => (988 - v) * OL, KOT = -4.5;
const BOY = { u: -100, v: -60, w: 2100, h: 1620 };
const egim = (u, v) => KOT * smooth(190, 660, u) * smooth(60, 520, v); // yol, doğuya ve güneye doğru alçalır
const HAVUZ = [900, 760], KAVIS = Array.from({ length: 48 }, (_, i) => { const a = (65 + i * 5) * PI / 180; return [HAVUZ[0] + 250 * Math.cos(a), HAVUZ[1] + 250 * Math.sin(a)]; });
const KUYRUK0 = new THREE.CatmullRomCurve3([[505, 1152], [660, 1154], [820, 1150], [950, 1133], [1080, 1085], [1180, 1022]].map(p => V3(p[0], 0, p[1]))).getPoints(26).map(p => [p.x, p.z]);
const ICKENAR0 = new THREE.CatmullRomCurve3([[1180, 1022], [1120, 1012], [1060, 1003], [1005.7, 986.6]].map(p => V3(p[0], 0, p[1]))).getPoints(8).map(p => [p.x, p.z]);
// Yola bakan duvar ile kulüp duvarının buluştuğu burun: iki hat yuvarlak bir uçta tek çizgi olarak döner
const [KUYRUK, ICKENAR] = (() => {
  const T = [1180, 1022], R = 17, bir = (a, b) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1]); return [(a[0] - b[0]) / L, (a[1] - b[1]) / L]; }, p = bir(KUYRUK0.at(-4), T), q = bir(ICKENAR0[2], T), fi = Math.acos(p[0] * q[0] + p[1] * q[1]), t = R / Math.tan(fi / 2), o = bir([p[0] + q[0], p[1] + q[1]], [0, 0]), C = [T[0] + o[0] * R / Math.sin(fi / 2), T[1] + o[1] * R / Math.sin(fi / 2)], ac = d => Math.atan2(T[1] + d[1] * t - C[1], T[0] + d[0] * t - C[0]), a0 = ac(p), fark = Math.atan2(Math.sin(ac(q) - a0), Math.cos(ac(q) - a0)), yay = Array.from({ length: 13 }, (_, i) => [C[0] + R * Math.cos(a0 + fark * i / 12), C[1] + R * Math.sin(a0 + fark * i / 12)]), uzak = s => Math.hypot(s[0] - T[0], s[1] - T[1]) > t + 6;
  return [[...KUYRUK0.filter(uzak), ...yay.slice(0, 7)], [...yay.slice(6), ...ICKENAR0.filter(uzak)]];
})();
// Doğu istinadı; 1034-1062 ve 1377-1413 arası merdiven ağzıdır
const DOGU = [[1030, 545], [1034, 546.2], [1062, 554.6], [1130, 575], [1250, 582], [1350, 578], [1364, 470], [1377, 466.9], [1413, 458.4], [1440, 452], [1560, 432], [1700, 425], [1716, 300], [1716, 120]];
const PLATO = [[30, 60], [30, 1190], [420, 1190], [420, 1152], ...KUYRUK, ...ICKENAR.slice(1), ...KAVIS.slice(1), ...DOGU, [1790, 112], [1790, 60]];
const platoda = (u, v) => inPoly(PLATO, u, v), kot = (u, v) => platoda(u, v) ? 0 : egim(u, v);
const YOLGUNEY = [[-900, 1345], [-100, 1345], [20, 1345], [300, 1352], [640, 1352], [860, 1335], [1100, 1262], [1400, 1135], [1700, 992], [1850, 918], [2000, 845], [2900, 420]];
const YOLDOGU = [[1822, -900], [1826, -60], [1832, 300], [1838, 600], [1830, 800], [1800, 940]], YOLBATI = [[-20, 1345], [-22, 1560], [-30, 2500]];
const egri = (p, n = 60) => new THREE.CatmullRomCurve3(p.map(q => V3(q[0], 0, q[1])), false, 'centripetal').getSpacedPoints(n).map(q => [q.x, q.z]);
const PATIKA = {
  ust: [[300, 322], [345, 368], [420, 385], [485, 405], [560, 425], [640, 440], [705, 478], [790, 497], [880, 480], [960, 456], [1016, 452], [1040, 480], [1064, 520], [1112, 531], [1190, 512], [1275, 474], [1340, 454], [1380, 449], [1395, 463]], ust2: [[1058, 516], [1051, 534], [1048, 552]],
  halka: Array.from({ length: 25 }, (_, i) => [592 + 100 * Math.cos(i / 24 * 6.2832), 535 + 98 * Math.sin(i / 24 * 6.2832)]), alt: [[552, 626], [578, 660], [606, 712], [620, 790], [602, 880], [604, 950], [650, 1020], [730, 1058], [860, 1062], [970, 1054], [1066, 1043]],
  dogu: [[1395, 538], [1399, 590], [1398, 660], [1398, 740], [1425, 820], [1440, 880], [1420, 945], [1350, 975]], dogu2: [[1400, 590], [1425, 545], [1475, 508], [1560, 470], [1640, 462], [1690, 468]], dogu3: [[1500, 512], [1560, 560], [1570, 660], [1568, 780], [1530, 880], [1470, 878], [1438, 880]],
  mutfak: [[1010, 985], [1040, 900], [1110, 840], [1200, 822], [1250, 850], [1270, 920], [1310, 965]],
};
// Ateş çukuru havuza doğru yuvarlak bir yarımada yapar; yanında havuz barı durur (tanıtım görsellerindeki yerleşim)
const ATES = [917.6, 913], ATESR = 56, BAR = [790, 922], JAKUZI = [[845, 662], [962, 655]], JAKR = 23; // jakuziler havuz kenarından suya taşan iki yuvarlak
const HAVUZSEKIL = (() => { const s = []; for (let i = 0; i < 160; i++) { const a = i / 160 * 6.2832; let r = 137; const d = Math.abs(Math.atan2(Math.sin(a + 1.571), Math.cos(a + 1.571))); if (d < .5) r += 16 * Math.cos(d / .5 * 1.571); for (const [cu, cv, R] of [[...ATES, ATESR], ...JAKUZI.map(j => [...j, 30])]) { const x = cu - HAVUZ[0], y = cv - HAVUZ[1] - 8, b = Math.cos(a) * x + Math.sin(a) * y, q = R * R - (x * x + y * y - b * b); if (b > 0 && q > 0) { const k = b - Math.sqrt(q), m = clamp(.5 + (r - k) / 16); r = lerp(r, k, m) - 8 * m * (1 - m); } } s.push([HAVUZ[0] + r * Math.cos(a), HAVUZ[1] + 8 + r * Math.sin(a)]); } return s; })();
const COCUKSEKIL = egri([[1120, 690], [1160, 680], [1195, 692], [1215, 655], [1250, 636], [1278, 655], [1268, 695], [1236, 722], [1222, 770], [1182, 796], [1140, 775], [1116, 735], [1120, 690]], 48).slice(0, -1), MINIK = Array.from({ length: 28 }, (_, i) => [1091 + 25 * Math.cos(i / 28 * 6.2832), 638 + 25 * Math.sin(i / 28 * 6.2832)]);
// Merdivenler: üst ucu (u, v), en (m), basamak sayısı, alt kot
const MERDIVEN = [[1395, 462, 3.2, 22, -4.1], [1048, 550, 2.6, 24, -4.4]];
// Kapalı otopark rampası: gişenin yanından istinat duvarının altına iner (u0-u1 arası, v0'dan duvara; y: duvar dibindeki kot, L: tünel boyu)
const RAMPA = { u0: 426, u1: 491, v0: 1188, v1: 1152, y: -3.35, L: 13, egim: .1 }, rampaKot = (u, v) => lerp(egim(u, RAMPA.v0) + .04, RAMPA.y, smooth(0, 1, (RAMPA.v0 - v) / (RAMPA.v0 - RAMPA.v1)));
const CEVREPARK = { u: 1120, v: 1580, a: 230, b: 105 }; // yolun karşısındaki küçük park
// Banklar: [u, v, açı, baktığı yön]; bitkiler, çitler ve çim bu yerleri boş bırakır
let BNK_ = null; const BANKLAR = () => BNK_ ??= (() => { const B = [], koy = (u, v, x, y) => B.push([u, v, Math.atan2(y === undefined ? 0 : -y, x) + 0, x, y]); for (const [p, en, s] of [['ust', 21, 1], ['ust2', 21, -1], ['alt', 22, -1], ['dogu', 23, 1], ['dogu2', 21, 1]]) { const q = uzunlukta(PATIKA[p], 78); q.forEach(([u, v], i) => { if (!i || i === q.length - 1) return; const [x, y] = teget(q, i), U = u - y * en * s, V = v + x * en * s; if (merdivende(U, V, 10) || Object.entries(PATIKA).some(([k, o]) => k !== p && hatUzak(uzunlukta(o, 12), U, V) < PATIKA_EN[k] / 2 + 12)) return; koy(U, V, y * s, -x * s); }); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .4; koy(592 + 77 * Math.cos(a), 535 + 75 * Math.sin(a), Math.cos(a), Math.sin(a)); } return B.map(b => [b[0], b[1], Math.atan2(-b[4], b[3]), b[3], b[4]]); })();
const PATIKA_EN = { ust: 27, ust2: 26, halka: 20, alt: 30, dogu: 32, dogu2: 28, dogu3: 20, mutfak: 24 };
const hatUzak = (p, u, v, kapali) => { let m = 1e9; for (let i = kapali ? 0 : 1; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1)); m = Math.min(m, Math.hypot(u - a[0] - dx * t, v - a[1] - dy * t)); } return m; };
const merdivende = (u, v, pay = 0) => MERDIVEN.some(([mu, mv, en, n]) => Math.abs(u - mu) < en / 2 / OL + 4 + pay && v > mv - 10 - pay && v < mv + n * .34 / OL + 12 + pay);
let PE_ = null; const yolPay = (u, v) => { PE_ ??= Object.entries(PATIKA).map(([k, p]) => [uzunlukta(p, 6), PATIKA_EN[k] / 2]); let m = 1e9; for (const [p, w] of PE_) m = Math.min(m, hatUzak(p, u, v) - w); return Math.min(m, Math.hypot(u - 1080, v - 1043) - 27); };
// Bir bitki bu noktaya dikilebilir mi: suya, patikaya, merdivene ve istinat duvarına taşmaz (sayı: gövde ve taç payı, plan pikseli)
const TAC = { agac: 30, agac2: 28, kizilA: 26, cicekli: 26, servi: 14, cam: 18, palmiye: 7, palmK: 8 };
function dikilir(t, u, v) {
  if (u < -20 || u > 1900 || v < 20 || v > 1300) return true; const agac = t in TAC, p = agac ? TAC[t] : 2;
  if (u > 400 && u < 510 && v > 1150 && v < 1335) return false; // kapalı otopark girişinin önü açık kalır
  for (const s of [HAVUZSEKIL, COCUKSEKIL, MINIK]) if (inPoly(s, u, v) || hatUzak(s, u, v, true) < (t === 'palmiye' ? 25 : agac ? Math.max(p * .45, 6) : 3)) return false;
  if (JAKUZI.some(q => Math.hypot(u - q[0], v - q[1]) < (agac ? 36 : 31))) return false; if (BANKLAR().some(q => Math.hypot(u - q[0], v - q[1]) < (agac ? 17 : 15) || Math.hypot(u - q[0] - q[3] * 13, v - q[1] - q[4] * 13) < 13)) return false;
  if (merdivende(u, v, agac ? 16 : 2)) return false; if (yolPay(u, v) < (agac ? p * .55 : 1.5)) return false;
  if (agac && t !== 'palmiye' && [DOGU, KUYRUK, ICKENAR].some(q => hatUzak(q, u, v) < p * .55)) return false;
  return true;
}
const E_PX = [185, 388, 418, 1165], B_PX = [400, 1675, 125, 312];

function vaziyetBoya(kucuk) { // zemin rengi: bütün siteyi tek dokuya çizer
  const w = kucuk ? 1280 : 2048, h = Math.round(w * BOY.h / BOY.w), k = w / BOY.w, r = rng(31), c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(k, 0, 0, k, -BOY.u * k, -BOY.v * k); g.lineJoin = g.lineCap = 'round';
  const yol = (p, kapa) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (kapa) g.closePath(); }, cizgi = (p, en, renk) => { yol(p); g.lineWidth = en; g.strokeStyle = renk; g.stroke(); }, dolu = (p, renk) => { yol(p, true); g.fillStyle = renk; g.fill(); }, daire = (u, v, R, renk) => { g.beginPath(); g.arc(u, v, R, 0, 7); g.fillStyle = renk; g.fill(); }, halka = (u, v, R, en, renk) => { g.beginPath(); g.arc(u, v, R, 0, 7); g.lineWidth = en; g.strokeStyle = renk; g.stroke(); };
  const benek = (n, u0, u1, v0, v1, R, renk, sart) => { for (let i = 0; i < n; i++) { const u = lerp(u0, u1, r()), v = lerp(v0, v1, r()); if (sart && !sart(u, v)) continue; g.globalAlpha = .07 + r() * .16; g.beginPath(); g.ellipse(u, v, R * (.4 + r()), R * (.3 + r() * .6), r() * 3, 0, 7); g.fillStyle = renk[Math.floor(r() * renk.length)]; g.fill(); } g.globalAlpha = 1; };
  // tarla
  g.fillStyle = '#5c6b36'; g.fillRect(BOY.u, BOY.v, BOY.w, BOY.h); benek(5200, BOY.u, BOY.u + BOY.w, BOY.v, BOY.v + BOY.h, 20, ['#4b5c2c', '#6d7a3e', '#42542a', '#7a8146', '#566a33']);
  // site içi çim
  const SITE = [[30, 60], [30, 1200], [830, 1200], [1180, 1130], [1500, 980], [1700, 872], [1790, 790], [1790, 60]]; dolu(SITE, '#647a38'); g.save(); yol(SITE, true); g.clip(); benek(1500, 30, 1790, 60, 1200, 34, ['#6f8540', '#587034', '#73873f']); g.restore();
  // lavanta basamakları ve toprak tarhlar
  { const q = egri([[583, 900], [584, 950], [622, 1030], [700, 1076], [790, 1086]], 60); cizgi(q, 40, '#5b5a3a'); for (let i = 2; i < q.length - 2; i += 3) { const a = q[i - 1], b = q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / L * 18, y = -(b[0] - a[0]) / L * 18; g.beginPath(); g.moveTo(q[i][0] - x, q[i][1] - y); g.lineTo(q[i][0] + x, q[i][1] + y); g.lineWidth = 7; g.strokeStyle = '#6b6a62'; g.stroke(); } }
  dolu(egri([[560, 925], [578, 960], [572, 1000], [545, 1040], [528, 1055], [548, 990], [560, 925]], 30), '#5a5c33'); dolu(egri([[775, 1085], [860, 1076], [960, 1070], [968, 1105], [920, 1130], [820, 1138], [775, 1120], [775, 1085]], 40), '#5f6238');
  benek(900, 400, 1780, 330, 1140, 9, ['#4f6630', '#7f9348', '#5d7436']);
  return canvasToTex(c);
}
function geceHaritasi(kucuk) { // gece zemine ve bitkilere vuran aydınlatma
  const w = kucuk ? 640 : 1024, h = Math.round(w * BOY.h / BOY.w), k = w / BOY.w, c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, -BOY.u * k, -BOY.v * k); g.globalCompositeOperation = 'lighter';
  const isik = (u, v, R, [r, b, m], a = 1) => { const q = g.createRadialGradient(u, v, 0, u, v, R), s = o => `rgba(${r},${b},${m},${o * a})`; q.addColorStop(0, s(1)); q.addColorStop(.25, s(.55)); q.addColorStop(.6, s(.14)); q.addColorStop(1, s(0)); g.fillStyle = q; g.fillRect(u - R, v - R, 2 * R, 2 * R); }, W_ = [255, 186, 122], L_ = [255, 205, 158], S_ = [60, 190, 225];
  g.fillStyle = 'rgba(255,184,130,.12)'; g.beginPath(); PLATO.forEach(q => g.lineTo(q[0], q[1])); g.fill(); g.beginPath(); g.arc(900, 760, 250, 0, 7); g.rect(1050, 590, 720, 400); g.fill();
  for (let v = 430; v < 1150; v += 42) isik(428, v, 70, W_, .55);
  for (let v = 425; v < 1165; v += 34) { isik(380, v, 62, W_, .8); isik(190, v, 60, W_, .5); } for (let u = 415; u < 1670; u += 34) { isik(u, 306, 60, W_, .8); isik(u, 128, 56, W_, .45); }
  for (const [ad, ad2] of [['ust', 3], ['ust2', 3], ['halka', 2], ['alt', 3], ['dogu', 3], ['dogu2', 3], ['dogu3', 3], ['mutfak', 3]]) egri(PATIKA[ad], 40).forEach((p, i) => { if (i % ad2 === 0) isik(p[0] + (i % 2 ? 12 : -12), p[1] + (i % 2 ? 8 : -8), 82, W_, .62); });
  KAVIS.forEach(([u, v], i) => { if (i % 2) isik(lerp(u, 900, .14), lerp(v, 760, .14), 125, L_, .6); }); { const q = rng(9); for (let i = 0; i < 90; i++) { const u = lerp(420, 1700, q()), v = lerp(330, 1120, q()); if (platoda(u, v)) isik(u, v, 70, W_, .5); } } isik(900, 768, 210, S_, .42); isik(1190, 710, 110, S_, .5); isik(1091, 638, 60, S_, .5); isik(1500, 720, 170, L_, .6); isik(1500, 640, 120, L_, .5); isik(1694, 680, 190, [190, 215, 255], .55); isik(1352, 890, 120, W_, .7); isik(1330, 742, 80, W_, .5); isik(1150, 920, 130, W_, .7); isik(620, 1080, 130, W_, .7); isik(230, 205, 170, L_, .4); isik(...ATES, 74, [255, 150, 70], .9); isik(...BAR, 85, L_, .8); isik(1080, 1043, 60, W_, .6); isik(1722, 470, 80, W_, .8);
  [...OTEL(uzunlukta(YOLGUNEY, 118), 46)].filter(p => p[0] > -60 && p[0] < 1960).forEach(p => isik(p[0], p[1] - 50, 120, [255, 190, 120], .5)); egri(YOLDOGU, 24).forEach(p => isik(p[0], p[1], 100, [255, 190, 120], .42)); for (let v = 420; v < 1250; v += 90) isik(110, v, 110, L_, .38); for (let u = 420; u < 1750; u += 110) isik(u, 85, 90, L_, .35);
  const t = canvasToTex(c); t.anisotropy = 1; return t;
}
// (u,v) çokgeninden yatay yüzey; doku konumu doğrudan vaziyet planından gelir
const planUV = (u, v) => [(u - BOY.u) / BOY.w, 1 - (v - BOY.v) / BOY.h];
function yuzey(poly, y = 0) {
  const p = poly.map(q => new THREE.Vector2(q[0], q[1])), ix = THREE.ShapeUtils.triangulateShape(p, []), P = [], U = [], I = []; for (const [u, v] of poly) { P.push(SX(v), y, SZ(u)); U.push(...planUV(u, v)); }
  for (let [a, b, c] of ix) { const n = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]); if (n < 0) [b, c] = [c, b]; I.push(a, b, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(poly.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function araziGeo(u0, u1, v0, v1, nu, nv, fn, eu = [], ev = []) { // eu, ev: eklenen ara çizgiler
  const sira = (a, b, n, e) => [...new Set([...Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)), ...e])].sort((x, y) => x - y), su = sira(u0, u1, nu, eu), sv = sira(v0, v1, nv, ev); nu = su.length - 1; nv = sv.length - 1; const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = su[i], v = sv[j]; P.push(SX(v), fn(u, v), SZ(u)); U.push(...planUV(u, v)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.computeVertexNormals(); } return g;
}
