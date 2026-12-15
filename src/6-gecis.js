// ---------- Geçişler: odalar arası süzülüş, makete yükseliş ve iniş, açılan halka ----------
// Önceki görüntünün üstünde yumuşak kenarlı bir halka açılır, eski kare hafifçe yaklaşıp kaybolur; yeni görüntü beklemeden altında çizilir
try { CSS.registerProperty({ name: '--g', syntax: '<percentage>', inherits: false, initialValue: '0%' }); } catch { }
function gecis(sn = .8, duz = false) {
  if (!A.ready) return; const f = $('#fade'), c = A.R.domElement, k = Math.min(1, (duz ? 2600 : 1600) / c.width); ACC.imza = ''; f.width = c.width * k; f.height = c.height * k; ACC.enabled = false; A.cmp.render(); f.getContext('2d').drawImage(c, 0, 0, f.width, f.height); f.getAnimations().forEach(a => a.cancel()); A.dirty = Math.max(A.dirty, 12);
  if (duz || !window.CSS?.registerProperty) return f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: sn * 1000, delay: 30, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'backwards' });
  f.animate([{ opacity: 1, '--g': '0%', transform: 'scale(1)' }, { opacity: 1, offset: .55 }, { opacity: 0, '--g': '150%', transform: 'scale(1.14)' }], { duration: sn * 1150, delay: 30, easing: 'cubic-bezier(.5,.02,.3,1)', fill: 'backwards' });
}
// Yürüme ağı: tur yolunun noktaları ile odaların bakış noktaları, aralarında engelsiz doğrular
const AG = { n: null };
function dogruBos(a, b) { const L = Math.hypot(a.x - b.x, a.z - b.z), m = Math.ceil(L / .08), y = a.y - EYE; if (Math.abs(a.y - b.y) > .02) return false; for (let i = 0; i <= m; i++) { const x = lerp(a.x, b.x, i / m), z = lerp(a.z, b.z, i / m); if (ground(x, z, y) === null || Math.abs(ground(x, z, y) - y) > .02 || blocked(x, z, y)) return false; } return true; }
function agKur() { const n = [...ROTA.map(k => V3(k[0], k[1], k[2])), ...ROOMS.map(r => V3(r.v[0], r.l * F2 + EYE, r.v[1]))], R = ROTA.length, E = n.map(() => []), bag = (i, j) => { const d = n[i].distanceTo(n[j]); E[i].push([j, d]); E[j].push([i, d]); }; for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) if (j === i + 1 && j < R || n[i].distanceTo(n[j]) < 4.5 && dogruBos(n[i], n[j])) bag(i, j); AG.n = n; AG.E = E; AG.R = R; }
function yolBul(p, h) { // p: bulunulan yer, h: ağdaki hedef düğüm
  if (!AG.n) agKur(); const n = AG.n, D = n.map(() => 1e9), O = [], Q = new Set(n.keys()); n.forEach((q, i) => { const d = q.distanceTo(p); if (d < .12 || d < 5 && dogruBos(p, q)) D[i] = d; }); if (D.every(d => d > 1e8)) { let m = null, b = 1.2; n.forEach((q, i) => { const d = q.distanceTo(p); if (d < b) { b = d; m = i; } }); if (m === null) return null; D[m] = b; }
  while (Q.size) { let i = null; for (const j of Q) if (i === null || D[j] < D[i]) i = j; if (D[i] > 1e8) return null; Q.delete(i); if (i === h) break; for (const [j, d] of AG.E[i]) if (D[i] + d < D[j]) { D[j] = D[i] + d; O[j] = i; } }
  const y = []; for (let i = h; i !== undefined; i = O[i]) y.unshift(n[i].clone()); y.unshift(p.clone()); for (let i = 1; i < y.length - 1;) if (y[i].distanceTo(y[i - 1]) < .12 || dogruBos(y[i - 1], y[i + 1])) y.splice(i, 1); else i++; if (y.length > 2 && y.at(-1).distanceTo(y.at(-2)) < .1) y.splice(-2, 1); return { y, L: D[h] };
}
function suzul(r) { // odaya yürüyerek gider; yol uzunsa ya da bulunamazsa false
  const q = yolBul(A.pos, (AG.n ?? (agKur(), AG.n)) && AG.R + ROOMS.indexOf(r)); if (!q || q.L > 17 || q.L < .25) return false; const c = q.y.length > 1 ? new THREE.CatmullRomCurve3(q.y, false, 'centripetal') : null; if (!c) return false; const y = r.l * F2, b = V3(r.v[2], y + r.v[3], r.v[4]).sub(q.y.at(-1));
  A.suz = { c, L: c.getLength(), t: 0, sn: 1.15 + q.L * .205, y0: A.yaw, p0: A.pitch, y1: Math.atan2(-b.x, -b.z), p1: Math.atan2(b.y, Math.hypot(b.x, b.z)), r, f0: A.fov }; A.go = null; A.keys = {}; A.itme = null; return true;
}
function suzAdim(dt) {
  const s = A.suz; s.t += dt; const k = Math.min(1, s.t / s.sn), e = lerp(yumusakGiris(k), k, .30 * Math.sin(PI * k)); s.c.getPointAt(e, A.pos); const o = s.c.getPointAt(Math.min(1, e + 1.1 / s.L)), d = o.sub(A.pos); if (d.lengthSq() > .04) s.yl = Math.atan2(-d.x, -d.z); s.yl ??= s.y1; const uz = smooth(1.5, 6, s.L), w0 = smooth(0, .22, k) * uz, w1 = smooth(uz ? .5 : 0, 1, k);
  let h = s.y0 + aciFark(s.yl, s.y0) * w0; h += aciFark(s.y1, h) * w1; A.yaw += aciFark(h, A.yaw) * (1 - Math.exp(-dt * 9)); A.pitch = lerp(lerp(s.p0, -.06, w0), s.p1, w1); A.fov = lerp(s.f0, 68, k) + 5 * uz * Math.sin(PI * k); A.dirty = Math.max(A.dirty, 4);
  if (k >= 1) { A.suz = null; A.yaw = s.y1; A.pitch = s.p1; A.fov = 68; A.gy = s.r.l * F2; A.still = true; hash(); }
}
// Makete yükseliş ve maketten odaya iniş
function kalk(yon, hedef) { A.kalk = { t: 0, yon, sn: yon > 0 ? 2.5 : 1.35, p0: yon > 0 ? A.pos.clone() : V3(hedef.v[0], hedef.l * F2 + EYE, hedef.v[1]).add(katKay(hedef.l)), hedef }; const k = A.kalk; k.l0 = yon > 0 ? k.p0.clone().add(V3(-Math.sin(A.yaw) * 1.5, -1.6, -Math.cos(A.yaw) * 1.5)) : V3(hedef.v[2], hedef.l * F2 + hedef.v[3], hedef.v[4]).add(katKay(hedef.l)); }
function kalkKamera(p, b) { const k = A.kalk, w = Math.min(1, k.t / k.sn), u = k.yon > 0 ? yumusakGiris(Math.pow(w, .8)) : 1 - Math.pow(w, 2.4) * .93, m = k.p0.clone().lerp(p, .3); m.y = Math.max(m.y, k.p0.y + 7); const a = k.p0.clone().lerp(m, u); p.copy(a.lerp(m.lerp(p, u), u)); b.lerpVectors(k.l0, b.clone(), smooth(0, .9, u)); return lerp(66, 40, u); }
function modGit(m) { // üst düğmeler: her kip kendi kamera hareketiyle açılır
  if (m === A.mode || A.ucus || A.kalk || m === 'doll' && A.mode === 'site') return; /* kuşbakışı yalnız bir dairenin içinden */ A.suz = null; const alt = A.mode === 'walk' && ['salon', 'mutfak', 'yemek', 'bahce'].includes(A.room) && A.pos.y < 2; document.body.classList.remove('panel'); $('#liste').setAttribute('aria-expanded', false); stopTour();
  if (m === 'site' && alt) return ucusCik(); if (m === 'walk' && A.mode === 'site') return ucusBaslat(0); if (m === 'walk') return dollOda(KATBAS(A.floor === 1 ? 1 : 0));
  if (m === 'site') { gecis(.9); setMode('site', true); const d = A.daire ?? DAIRELER[0], s = siteIlk(); Object.assign(A.so, { a: d.bakis.a, e: d.bakis.e, r: d.bakis.r, hr: d.bakis.r }); A.so.t.set(...d.etiket); siteOdak(null); return hash(); }
  const yr = A.mode === 'walk'; gecis(.8); if (yr) kalk(1); setMode('doll', true); if (yr) A.ayr = 0; else A.yak = { r: A.orb.r, t: 0 }; hash();
}
function dollOda(r) { if (A.kalk) return; A.yak = null; A.fin = null; kalk(-1, r); }
