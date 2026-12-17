// ---------- Yürüyüş: engelin çevresinden dolanan yol ve fare kilidi ----------
// Yol, 10 cm'lik ızgarada aranır: her düğüm kendi zemin kotunu taşır, böylece merdiven ve iki kat tek aramada çözülür
const IZG = .1, ENG = {}, doluMu = (x, z, y) => { // ızgaraya oturan sorgular bir kez hesaplanır
  const s = y < .3 ? 0 : y <= 1.6 ? 1 : y <= 2.8 ? 2 : 3, i = Math.round(x / IZG) + 10, j = Math.round(z / IZG) + 10, T = ENG[s] ??= new Uint8Array(170 * 170), k = j * 170 + i; return (T[k] ||= blocked((i - 10) * IZG, (j - 10) * IZG, y) ? 2 : 1) === 2;
};
function yuruYol(hx, hz, hy) {
  const y0 = A.gy ?? A.pos.y - EYE, X0 = Math.round(A.pos.x / IZG) * IZG, Z0 = Math.round(A.pos.z / IZG) * IZG, bas = blocked(X0, Z0, y0), uz = (x, z) => Math.hypot(x - hx, z - hz), kat = y => Math.abs(y - hy) > .3 ? 2.5 + Math.abs(y - hy) : 0;
  const H = [], it = n => { let i = H.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (H[p].f <= n.f) break; H[i] = H[p]; i = p; } H[i] = n; }, al = () => { const r = H[0], n = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1].f < H[c].f) c++; if (H[c].f >= n.f) break; H[i] = H[c]; i = c; } H[i] = n; } return r; };
  const D = new Map(), Y8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]], ad = (i, j, y) => (i + 200) + (j + 200) * 1000 + Math.round((y + 1) * 50) * 1e6; let en = null, eu = 1e9, say = 0;
  const s = { i: 0, j: 0, x: A.pos.x, z: A.pos.z, y: y0, g: 0, f: uz(X0, Z0), p: null }; D.set(ad(0, 0, y0), 0); it(s);
  while (H.length && say++ < 60000) {
    const n = al(), k = ad(n.i, n.j, n.y); if (n.g > D.get(k) + 1e-6) continue; const u = uz(n.x, n.z) + kat(n.y); if (u < eu - 1e-4) { eu = u; en = n; } if (u < IZG * .75) break;
    for (const [a, c, w] of Y8) {
      const i = n.i + a, j = n.j + c, x = X0 + i * IZG, z = Z0 + j * IZG; if (x < -.3 || x > 13.7 || z < .05 || z > 14.1) continue; const y = ground(x, z, n.y); if (y === null) continue; const q = ad(i, j, y); if (doluMu(x, z, y) && !(bas && Math.hypot(x - X0, z - Z0) < .6)) continue;
      if (a && c) { const g1 = ground(x, n.z, n.y), g2 = ground(n.x, z, n.y); if (g1 === null || g2 === null || doluMu(x, n.z, g1) || doluMu(n.x, z, g2)) continue; } /* köşeden sürtünerek geçilmez */
      let dar = 0; if (doluMu(x + .2, z, y) || doluMu(x - .2, z, y) || doluMu(x, z + .2, y) || doluMu(x, z - .2, y)) dar = .07; const g = n.g + w * IZG + dar + Math.abs(y - n.y) * .4; if (g < (D.get(q) ?? 1e9) - 1e-6) { D.set(q, g); it({ i, j, x, z, y, g, f: g + uz(x, z), p: n }); }
    }
  }
  if (!en || en === s) return null; const P = []; for (let n = en; n; n = n.p) P.unshift(n); if (eu < IZG * .75) { P.at(-1).x = hx; P.at(-1).z = hz; }
  const duz = (a, c) => { const L = Math.hypot(c.x - a.x, c.z - a.z), m = Math.max(1, Math.ceil(L / .05)); let y = a.y; for (let i = 1; i <= m; i++) { const x = lerp(a.x, c.x, i / m), z = lerp(a.z, c.z, i / m); y = ground(x, z, y); if (y === null || blocked(x, z, y) && !(bas && Math.hypot(x - X0, z - Z0) < .6)) return false; } return Math.abs(y - c.y) < .02; };
  const R = []; for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && !duz(P[i], P[j])) j = j - i > 24 ? j - 6 : j - 1; R.push({ x: P[j].x, z: P[j].z }); i = j; } return R;
}
// Yolu izler: köşelere yaklaşınca bir sonraki noktaya yumuşakça döner, sonda yavaşlar
function yuruAdim(dt) {
  const g = A.go, Y = g.y; let p = Y[0], d = Math.hypot(p.x - A.pos.x, p.z - A.pos.z); while (Y.length > 1 && d < .07) { Y.shift(); p = Y[0]; d = Math.hypot(p.x - A.pos.x, p.z - A.pos.z); } let kal = d; for (let i = 1; i < Y.length; i++) kal += Math.hypot(Y[i].x - Y[i - 1].x, Y[i].z - Y[i - 1].z);
  g.v += (2.3 * clamp(kal * 1.5, .22, 1) - g.v) * (1 - Math.exp(-dt * 7)); A.dirty = 6; if (kal < .04) { A.go = null; return; } const q = Math.min(d, g.v * dt), x0 = A.pos.x, z0 = A.pos.z; move((p.x - x0) / d * q, (p.z - z0) / d * q); g.dur = Math.hypot(A.pos.x - x0, A.pos.z - z0) < q * .2 ? (g.dur ?? 0) + dt : 0; if (g.dur > .35) A.go = null;
}
// Fare kilidi: daire gezilirken imleç gizlenir, bakış doğrudan fareyi izler; Esc serbest bırakır
const KILIT = { on: false, iste: false, s: 0, red: 0, yok: false };
const kilitOlur = () => A.basladi && A.mode === 'walk' && !A.tour && !A.fin && !A.ucus && !A.kalk;
// Esc'den sonra tarayıcı kısa süre yeni kilide izin vermez: istek sessizce yinelenir. Hiç izin vermeyen ortamda (yok) tıklama eskisi gibi yürütür
function kilitle(n = 0, no = ++KILIT.s) { const c = $('#c'), red = () => { if (KILIT.on || no !== KILIT.s) return; if (n < 5) setTimeout(() => { if (no === KILIT.s && navigator.userActivation?.isActive !== false) kilitle(n + 1, no); }, 320); else if (++KILIT.red > 1) KILIT.yok = true; }; if (KILIT.on || !c.requestPointerLock || !matchMedia('(pointer:fine)').matches || !kilitOlur()) return; try { c.requestPointerLock()?.catch?.(red); } catch { red(); } }
function kilitBirak() { KILIT.iste = false; if (document.pointerLockElement) document.exitPointerLock(); }
function kilitKur() {
  addEventListener('pointerdown', e => { if (e.target !== $('#c')) KILIT.s++; }, true); // düğmeye basıldıysa bekleyen kilit isteği düşer
  document.addEventListener('pointerlockchange', () => { KILIT.on = document.pointerLockElement === $('#c'); document.body.classList.toggle('kilit', KILIT.on); $('#esc').textContent = KILIT.on ? 'Fareyi serbest bırakmak için Esc' : 'Fareyle bakmak için görüntüye tıklayın'; if (KILIT.on) { KILIT.red = 0; KILIT.yok = false; $('#ipucu')?.classList.add('off'); document.activeElement?.blur?.(); } else A.keys = {}; KILIT.atla = 2; });
  document.addEventListener('mousemove', e => { if (!KILIT.on || A.suz || A.fin || A.ucus || A.tour) return; if (KILIT.atla-- > 0) return; const x = e.movementX, y = e.movementY; if (Math.abs(x) > 350 || Math.abs(y) > 350) return; /* bazı sürücülerin ani sıçraması */ if (KILIT.orta) return kaydir(x, y); const k = .0013 * A.fov / 68; A.yaw -= x * k; A.pitch = clamp(A.pitch - y * k, -1.35, 1.35); A.dirty = Math.max(A.dirty, 4); });
}
// Daireye düğmeyle girilince kilit, görüntü hazır olur olmaz kendiliğinden kurulur
function kilitAdim() { const o = kilitOlur(); if (o !== KILIT.o) { KILIT.o = o; document.body.classList.toggle('gezer', o); if (o) KILIT.iste = true; } if (KILIT.on) { if (!kilitOlur()) kilitBirak(); return; } if (KILIT.iste && kilitOlur() && !A.suz) { KILIT.iste = false; if (navigator.userActivation?.isActive) kilitle(); } }
