// ---------- Prosedürel dokular: ahşap damarı, taş, kumaş, halı, tablo ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const NT = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) NT[i] = r(); }
const md = (a, n) => ((a % n) + n) % n;
// Döşenebilir değer gürültüsü: px, py tam sayı periyot
function noise(x, y, px = 256, py = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = md(xi, px), x1 = md(xi + 1, px), y0 = md(yi, py), y1 = md(yi + 1, py);
  const h = (a, b) => NT[((a * 157 + b * 2719 + ((a * b) << 2)) & 65535)];
  return lerp(lerp(h(x0, y0), h(x1, y0), u), lerp(h(x0, y1), h(x1, y1), u), v);
}
function fbm(x, y, px, py, oct = 4) {
  let s = 0, a = .5, t = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x + i * 17 * px, y + i * 31 * py, px, py); t += a; a *= .5; x *= 2; y *= 2; px *= 2; py *= 2; }
  return s / t;
}

const MAXA = 8;
function finishTex(tex, sx, sy, srgb) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = MAXA;
  if (sx) tex.repeat.set(1 / sx, 1 / sy);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// fn(u,v) -> [r,g,b, yükseklik, pürüzlülük]
const WORK = typeof document === 'undefined';
const mkCanvas = (w, h) => { if (WORK) return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Ham pikselleri three.js dokusuna çevirir (ana iş parçacığında)
function toTex(o) {
  if (o.bm) { const c = mkCanvas(o.bm.width, o.bm.height); c.getContext('2d').drawImage(o.bm, 0, 0); o.bm.close?.(); return canvasToTex(c); }
  const out = {}; for (const [k, a] of Object.entries(o.px)) { const c = mkCanvas(o.w, o.h); c.getContext('2d').putImageData(new ImageData(a, o.w, o.h), 0, 0); out[k] = finishTex(new THREE.CanvasTexture(c), o.sx, o.sy, k === 'map'); if (o.rot) out[k].rotation = o.rot; } return out;
}
function bake(w, h, sx, sy, fn, { bump = 2, color = true, rough = true, rot = 0 } = {}) {
  const ci = new ImageData(w, h), ni = new ImageData(w, h), ri = new ImageData(w, h), H = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const o = fn(x / w, y / h), k = i * 4;
    ci.data[k] = o[0]; ci.data[k + 1] = o[1]; ci.data[k + 2] = o[2]; ci.data[k + 3] = 255;
    H[i] = o[3];
    const r = clamp(o[4] ?? 1) * 255; ri.data[k] = r; ri.data[k + 1] = r; ri.data[k + 2] = r; ri.data[k + 3] = 255;
  }
  const px = {}; if (color) px.map = ci.data; if (rough) px.roughnessMap = ri.data;
  let hs = 0; if (bump) { let a = 1e9, b = -1e9; for (const q of H) { a = Math.min(a, q); b = Math.max(b, q); } hs = b - a || 1; for (let i = 0; i < H.length; i++) ni.data[i * 4] = (H[i] - a) / hs * 255 + .5; px.normalMap = ni.data; }
  return { w, h, sx, sy, rot, px, bump, hs };
}
// --- Ahşap --- u: damara dik (m), v: damar boyunca (m)
function woodAt(u, v, c, seed = 0) {
  const w1 = fbm(u * 2.1 + seed, v * .42 + seed * 3, 256, 256, 3), w2 = fbm(u * 9 + seed * 2, v * 1.6 + seed, 256, 256, 2);
  const x = u * 15 + (w1 - .5) * 13 + (w2 - .5) * .7, f = x - Math.floor(x), k = .55 + .9 * noise(Math.floor(x) * 3.7 + seed, v * .3, 4096, 4096);
  const ring = smooth(0, .82, f) * (1 - smooth(.88, 1, f)) * k; // yıl halkası: yavaş koyulaşır, birden açılır
  const fib = noise(u * 640 + seed * 9, v * 6, 4096, 4096), fib2 = noise(u * 190 + seed * 5, v * 2.4, 4096, 4096), fib3 = noise(u * 55 + seed * 4, v * 1.1, 4096, 4096);
  const pore = smooth(.80, .97, noise(u * 560 + seed, v * 26 + seed, 4096, 4096)) * (.35 + .65 * ring), tone = fbm(u * 1.3 + seed * 7, v * .5, 256, 256, 3);
  const t = clamp(.34 * ring + .26 * (fib - .5) + .34 * (fib2 - .5) + .36 * (fib3 - .5) + 1.2 * (tone - .5) + .38);
  let col = mixc(c[0], c[1], t); col = mixc(col, c[2], clamp(pore * .42 + ring * ring * .2));
  return [col[0], col[1], col[2], .5 + fib * .16 - pore * .5 - ring * .08, .80 + fib * .14 - ring * .08 + pore * .1];
}
const woodPal = p => p.map(hex); // [açık, orta, koyu damar]
function texWood(p, S = 1.2) {
  const c = woodPal(p);
  return bake(1024, 2048, S, S * 2, (u, v) => {
    // kenarlarda yumuşak geçişle döşenebilir yap
    const a = woodAt(u * S, v * S * 2, c, 3.1); const e = smooth(.93, 1, u), f = smooth(.95, 1, v);
    if (e <= 0 && f <= 0) return a;
    const b = woodAt((u - 1) * S + 0, v * S * 2, c, 3.1), d = woodAt(u * S, (v - 1) * S * 2, c, 3.1);
    const m = a.map((x, i) => lerp(x, b[i], e)); return m.map((x, i) => lerp(x, d[i], f));
  }, { bump: 1.3 });
}
// Balıksırtı parke
function texHerring(p, W = .09, n = 6, vary = .16) {
  const c = woodPal(p), cells = n * 4, S = cells * W, g = .0011;
  return bake(1024, 1024, S, S, (u, v) => {
    const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const m = md(i - j, 2 * n); let al, ac, id;
    if (m < n) { al = (m + fx) * W; ac = fy * W; id = md(i - m, cells) * 131 + j * 17; }
    else { const k = 2 * n - 1 - m; al = (k + fy) * W; ac = fx * W; id = i * 57 + md(j - k, cells) * 263 + 9000; }
    const r = NT[(id * 7919) & 65535], r2 = NT[(id * 104729 + 11) & 65535];
    const a = woodAt(ac + r * 8, al + r2 * 20, c, r * 40), k = 1 - vary + r2 * vary * 2;
    const e = Math.min(ac, W - ac, al, n * W - al), gap = smooth(g, g * 2.6, e);
    return [a[0] * k * lerp(.45, 1, gap), a[1] * k * lerp(.42, 1, gap), a[2] * k * lerp(.4, 1, gap), a[3] * .35 + gap * 1.1, a[4]];
  }, { bump: 1.1, rot: Math.PI / 4 });
}
// Geniş tahta parke: şaşırtmalı derzli, hafif pahlı
function texPlank(p, W = .19, n = 6, vary = .08) {
  const c = woodPal(p), S = W * n, L = S * 2, g = .0012;
  return bake(1024, 2048, S, L, (u, v) => {
    const x = u * n, i = Math.floor(x), ac = (x - i) * W, kay = NT[(i * 911 + 3) & 65535] * .5 + (i % 2) * .5, y = md(v + kay, 1), al = y * L, r = NT[(i * 7919 + 77) & 65535], r2 = NT[(i * 104729 + 11) & 65535];
    let a = woodAt(ac + r * 9, al + r2 * 20, c, r * 40); const k = 1 - vary + r2 * vary * 2, e = Math.min(ac, W - ac, al, L - al), gap = smooth(g, g * 2.8, e);
    return [a[0] * k * lerp(.4, 1, gap), a[1] * k * lerp(.38, 1, gap), a[2] * k * lerp(.36, 1, gap), a[3] * .75 + gap * 1.5 + (NT[(i * 331 + 9) & 65535] - .5) * .12, lerp(.8, 1, gap) * (.86 + r2 * .14) * a[4] + .04];
  }, { bump: 1.1 });
}
// Mala izli mikro beton sıva (gri tonlu)
const texBeton = () => bake(1024, 1024, 2.6, 2.6, (u, v) => { const q = fbm(u * 5, v * 5, 5, 5, 4), n = fbm(u * 6 + q * 1.6, v * 9 + q * 1.2, 6, 9, 5), m = fbm(u * 24 + q * 3, v * 34, 24, 34, 3), f = noise(u * 420, v * 420, 420, 420); return G3(.86 + (n - .5) * .42 + (m - .5) * .10 + (f - .5) * .02, n * 1.1 + m * .6 + f * .12, 1); }, { bump: .9, rough: false });
// Damarlı taş
function stoneAt(u, v, c, o) {
  const P = 4, q = fbm(u * P, v * P, P, P, 4), w = fbm(u * P + 5.2 + q * 1.5, v * P + 1.3 + q * 1.5, P, P, 4);
  const cl = fbm(u * P + w * 2, v * P + q * 2, P, P, 5);
  const ve = (f, off, pw) => { const n = fbm(u * f + off + w * o.warp, v * f + off * 2 + q * o.warp, f, f, 4); return Math.pow(1 - Math.abs(n * 2 - 1), pw); };
  const v1 = ve(3, 2.3, o.sharp) * smooth(.35, .65, cl + .12), v2 = ve(7, 8.1, o.sharp * 1.3) * .5 * smooth(.4, .7, q + .1);
  let col = mixc(c[0], c[1], smooth(.3, .75, cl)); col = mixc(col, c[2], clamp((v1 + v2) * o.vein));
  if (c[3]) col = mixc(col, c[3], clamp(ve(3, 5.7, o.sharp * 1.6) * o.vein * .8));
  return [col[0], col[1], col[2], .5, .82 + cl * .25];
}
const texMarble = (p, S = 2.4, o = {}) => { const c = p.map(hex), k = { warp: 1.6, sharp: 16, vein: .85, ...o }; return bake(1024, 1024, S, S, (u, v) => stoneAt(u, v, c, k), { bump: 0 }); };
// Büyük ebat porselen karo
function texTile(p, { w = 1.2, h = .6, grout = '#8d8c89', off = .5, vein = .25, contrast = 1 } = {}) {
  const c = p.map(hex), G = hex(grout), nx = 2, ny = 4, S = w * nx, T = h * ny, g = .0016;
  return bake(1024, 1024, S, T, (u, v) => {
    const ty = Math.floor(v * ny), xo = u * nx + (ty % 2) * off, tx = md(Math.floor(xo), nx), fx = (xo - Math.floor(xo)) * w, fy = (v * ny - ty) * h;
    const r = NT[(tx * 37 + ty * 101 + 5) * 97 & 65535], e = Math.min(fx, w - fx, fy, h - fy), k = smooth(g * .7, g * 1.4, e);
    const a = stoneAt(fx / 2.4 + r * 3, fy / 2.4 + r * 7, c, { warp: 1.8, sharp: 10, vein });
    const gr = (noise(u * 700, v * 700, 700, 700) - .5) * 5 * contrast, b = .965 + r * .07;
    const col = mixc(G, [a[0] * b + gr, a[1] * b + gr, a[2] * b + gr], k);
    return [...col, k + noise(u * 60, v * 60, 60, 60) * .05, lerp(1, .82 + a[4] * .15, k)];
  }, { bump: 1.2 });
}
function voro(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const a = md(xi + i, p), b = md(yi + j, p), k = (a * 127 + b * 3119 + 77) & 65535;
    const dx = xi + i + NT[k] - x, dy = yi + j + NT[(k + 4096) & 65535] - y, d = dx * dx + dy * dy;
    if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d;
  }
  return [Math.sqrt(d1), Math.sqrt(d2), id];
}
// --- Kumaşlar (gri tonlu; renk malzemeden gelir) ---
const G3 = (k, h, r = 1) => { const c = clamp(k) * 255; return [c, c, c, h, r]; };
const texLinen = () => bake(512, 512, .42, .42, (u, v) => {
  const N = 110, a = Math.sin(u * N * 6.283 + noise(u * 12, v * 60, 12, 60) * 2.2), b = Math.sin(v * N * 6.283 + noise(u * 60, v * 12, 60, 12) * 2.2);
  const ck = (Math.floor(u * N * 2) + Math.floor(v * N * 2)) % 2 ? a : b, sl = noise(u * 160, v * 14, 160, 14) * .5 + noise(u * 14, v * 160, 14, 160) * .5;
  return G3(.84 + ck * .03 + (sl - .5) * .13, ck * .42 + sl * .6, 1);
}, { bump: 1.5, rough: false });
const texBoucle = () => bake(512, 512, .3, .3, (u, v) => {
  const w = fbm(u * 20, v * 20, 20, 20, 3), [a, b] = voro(u * 46 + w * 2, v * 46 - w * 2, 46), h = 1 - a * 1.1, l = Math.sin(a * 22 + w * 9) * .15;
  return G3(.84 + h * .13 + l * .16 + (w - .5) * .08, h * 2 + l * 2, 1);
}, { bump: 1.7, rough: false });
const texVelvet = () => bake(512, 512, .9, .9, (u, v) => {
  const n = fbm(u * 5, v * 7, 5, 7, 4), f = noise(u * 256, v * 128, 256, 128);
  return G3(.8 + (n - .5) * .34 + (f - .5) * .07, f * .3 + n * 1.5, 1);
}, { bump: 1, rough: false });
const texLeather = () => bake(512, 512, .35, .35, (u, v) => {
  const w = fbm(u * 10, v * 10, 10, 10, 3), [a, b] = voro(u * 80 + w * 3, v * 80 + w * 2, 80), n = fbm(u * 4, v * 4, 4, 4, 4), e = smooth(0, .22, b - a);
  return G3(.74 + (n - .5) * .5 + e * .08, e * .9 + n, .7 + n * .4 - e * .1);
}, { bump: 1 });
const texKnit = () => bake(512, 512, .3, .3, (u, v) => {
  const N = 14, x = u * N, y = v * N * 1.4, fx = md(x, 1) - .5, sh = Math.abs(fx) * 1.1, st = md(y + sh, 1), h = Math.sin(st * Math.PI) * Math.pow(Math.sin(md(x * 2, 1) * Math.PI), .6), f = noise(u * 200, v * 200, 200, 200);
  return G3(.58 + h * .36 + (f - .5) * .12, h * 5 + f * .6, 1);
}, { bump: 1.4, rough: false });
const texPlaster = () => bake(512, 512, 1.6, 1.6, (u, v) => { const n = fbm(u * 8, v * 8, 8, 8, 5), f = noise(u * 220, v * 220, 220, 220); return G3(.965 + (n - .5) * .045, n * 1.4 + f * .35, 1); }, { bump: .8, rough: false });
const texLeaf = () => bake(128, 256, 1, 1, (u, v) => { const x = Math.abs(u - .5) * 2, r = Math.pow(1 - x, 14), s = Math.pow(.5 + .5 * Math.sin((v * 9 - x * 1.5) * 6.283), 10) * .35; return G3(.72 + r * .28 + s * .25 + noise(u * 12, v * 24, 12, 24) * .1, -r - s, .8); }, { bump: 1.5 });

// --- 2D tuval yardımcıları ---
function canvasTex(w, h, draw, grain = 0) {
  const c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  if (grain) { const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (NT[(i * 13 + (i >> 9)) & 65535] - .5) * grain; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); }
  return WORK ? { bm: c.transferToImageBitmap() } : canvasToTex(c);
}
function canvasToTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXA; return t; }
const rugNoise = (g, w, h, amt = 22) => {
  const d = g.getImageData(0, 0, w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const n = (noise(x * .5, y * .9, 4096, 4096) - .5) * amt + (fbm(x / 70, y / 70, 64, 64, 4) - .5) * amt * 1.7; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  g.putImageData(d, 0, 0);
};
const RUG = {
  dokuma: (a, b) => canvasTex(768, 1024, (g, w, h) => { // ince yollu el dokuması
    const A = hex(a), B = hex(b), d = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const q = fbm(x / 120, y / 50, 64, 64, 3) - .5, s = .5 + .5 * Math.sin(y / 8 * 3.1416 + q * 1.2), il = .5 + .5 * Math.sin(x * .9 + (Math.floor(y / 8) % 2) * 3.1), m = mixc(B, A, clamp(s * .62 + il * .16 + q * .7 + .12)); d.data[i] = m[0]; d.data[i + 1] = m[1]; d.data[i + 2] = m[2]; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); rugNoise(g, w, h, 13);
  }),
  yay: (a, b) => canvasTex(768, 1024, (g, w, h) => { // oyma yay desenli halı
    const A = hex(a), B = hex(b), d = g.createImageData(w, h), M = [[0, h, 1], [w, 0, 1]];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { let t = 0, r = Math.hypot(x, y - h), q = Math.hypot(x - w, y); if (r < 560) t = Math.pow(.5 + .5 * Math.sin(r / 5.2), 3); else if (q < 420) t = Math.pow(.5 + .5 * Math.sin(q / 5.2), 3); else t = Math.pow(.5 + .5 * Math.sin(y / 5.2), 3) * .8; const m = mixc(A, B, t * .75 + (fbm(x / 200, y / 200, 64, 64, 3) - .5) * .25); d.data[i] = m[0]; d.data[i + 1] = m[1]; d.data[i + 2] = m[2]; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); rugNoise(g, w, h, 12);
  }),
  abstract: (a, b, c) => canvasTex(768, 1024, (g, w, h) => {
    const A = hex(a), B = hex(b), C = hex(c), d = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const q = fbm(x / 190, y / 260, 64, 64, 4), n = fbm(x / 240 + q * 2.4, y / 170 + q * 2, 64, 64, 5); let m = mixc(A, B, smooth(.4, .56, n)); m = mixc(m, C, smooth(.035, 0, Math.abs(n - .52)) * .55 + smooth(.64, .74, n) * .6);
      d.data[i] = m[0]; d.data[i + 1] = m[1]; d.data[i + 2] = m[2]; d.data[i + 3] = 255;
    } g.putImageData(d, 0, 0); rugNoise(g, w, h);
  }),
  cizgi: (a, b) => canvasTex(768, 1024, (g, w, h) => { // oyma dokulu, ton sür ton halı
    const A = hex(a), B = hex(b), d = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const q = fbm(x / 300, y / 300, 64, 64, 3), s = Math.sin((y + q * 260) / 13), m = mixc(A, B, smooth(.72, 1, s) * .75 + q * .22); d.data[i] = m[0]; d.data[i + 1] = m[1]; d.data[i + 2] = m[2]; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); rugNoise(g, w, h, 16);
  }),
};

// --- Tablolar ---
const ART = {
  leke: (bg, cs, s) => canvasTex(512, 680, (g, w, h) => { // büyük, kıyısı pürüzlü mineral lekeler
    const B = hex(bg), C = cs.map(hex), d = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const u = x / w, v = y / h, n = fbm(u * 3 + s, v * 3, 64, 64, 6), k = fbm(u * 9 + s * 2, v * 9, 64, 64, 5); let m = mixc(B, mixc(B, C[2], .5), smooth(.35, .7, k)); m = mixc(m, C[1], smooth(.0, .015, n * .9 - .20 - Math.abs(v - .78) * .9 + u * .12)); m = mixc(m, C[0], smooth(.0, .012, n * 1.05 - .10 - Math.hypot(u - .72, (v - .22) * 1.1) * 1.05 + (k - .5) * .1)); const t = (k - .5) * 26 + (noise(x * .8, y * .8, 4096, 4096) - .5) * 8; d.data[i] = m[0] + t; d.data[i + 1] = m[1] + t; d.data[i + 2] = m[2] + t; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  }),
  ink: (bg, ink, ac, s) => canvasTex(512, 680, (g, w, h) => {
    const r = rng(s); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const x = w * (.25 + r() * .5), y = h * (.2 + r() * .6), R = 60 + r() * 130, a0 = r() * 6; g.strokeStyle = k === 2 ? ac : ink; for (let i = 0; i < 70; i++) { g.globalAlpha = .12 + r() * .5; g.lineWidth = 1 + r() * 3; const q = R + (i - 35) * (k === 2 ? .7 : 1); g.beginPath(); g.ellipse(x, y, Math.abs(q), Math.abs(q * (.7 + r() * .03)), a0, a0, a0 + 2.5 + r() * 1.4); g.stroke(); } } g.globalAlpha = 1;
  }, 12),
  katman: (bg, cs, s) => canvasTex(512, 680, (g, w, h) => { // kabartma sıva etkili, sakin katmanlar
    const r = rng(s), C = cs.map(hex), B = hex(bg), K = C.map((c, i) => ({ c, x: w * (.15 + r() * .7), y: h * (.35 + i * .22 + r() * .12), R: w * (.34 + r() * .28), e: .75 + r() * .6 })), d = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { let m = B, l = 0; const n = fbm(x / 60 + s, y / 60, 64, 64, 4) - .5; for (const k of K) { const q = Math.hypot(x - k.x, (y - k.y) * k.e) / k.R + n * .05; m = mixc(m, k.c, smooth(1.004, .996, q) * .94); l += smooth(1.07, 1, q) * smooth(.985, 1.004, q) * -16 + smooth(.96, .995, q) * smooth(1, .99, q) * 9; } const t = l + n * 16 + (noise(x * .7, y * .7, 4096, 4096) - .5) * 9; d.data[i] = m[0] + t; d.data[i + 1] = m[1] + t; d.data[i + 2] = m[2] + t; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  }),
};

const texGrass = () => bake(512, 512, 2.2, 2.2, (u, v) => { const n = fbm(u * 8, v * 8, 8, 8, 4), f = noise(u * 180, v * 90, 180, 90), c = mixc([74, 98, 44], [134, 156, 78], clamp(n * .7 + f * .45 - .1)); return [...c, f * 2, 1]; }, { bump: 1.2 });
const texFoliage = () => bake(512, 512, 1.6, 1.6, (u, v) => { const [a, , id] = voro(u * 34, v * 34, 34), n = fbm(u * 6, v * 6, 6, 6, 3), c = mixc([52, 78, 36], [140, 168, 88], clamp(NT[id] * .6 + n * .6 - .2 - a * .25)); return [...c, (1 - a) * 4, 1]; }, { bump: 1.2 });
const TEX = { wood: texWood, herring: texHerring, plank: texPlank, beton: texBeton, marble: texMarble, tile: texTile, linen: texLinen, boucle: texBoucle, velvet: texVelvet, leather: texLeather, knit: texKnit, plaster: texPlaster, leaf: texLeaf, grass: texGrass, foliage: texFoliage };
for (const [k, f] of Object.entries(RUG)) TEX['rug.' + k] = f; for (const [k, f] of Object.entries(ART)) TEX['art.' + k] = f;
globalThis.TEX = TEX; globalThis.URET = (k, a) => TEX[k](...a);
