// ---------- Yardımcılar ve gömülü dokular (üretici: araclar/dokular.js) ----------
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
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function canvasTex(w, h, draw, grain = 0) {
  const c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  if (grain) { const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (NT[(i * 13 + (i >> 9)) & 65535] - .5) * grain; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); }
  return canvasToTex(c);
}
function canvasToTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXA; return t; }

// Dokular WebP olarak gömülüdür: renk (c), yükseklik (h, normal haritası ekran kartında türetilir), pürüzlülük (r)
const webpBit = async s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return createImageBitmap(new Blob([u], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }); };
const NORM = { cep: new Map(), L: [], yeniden() { const L = this.L; this.L = []; for (const [bm, d, rt] of L) normalUret(bm, d, rt); } }; // L: bellek kaybında yeniden çizilecekler
function normalUret(bm, d, eski = null) { // yükseklikten normal: WebGL tarafında tek geçiş, mipmap'li
  const R = A.R, t = new THREE.Texture(bm); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  NORM.m ??= new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: 1 } }, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'uniform sampler2D t; uniform float b; float H( ivec2 p ) { ivec2 s = textureSize( t, 0 ); return texelFetch( t, ( p + s ) % s, 0 ).r; } void main() { ivec2 p = ivec2( gl_FragCoord.xy ); vec3 n = normalize( vec3( ( H( p - ivec2( 1, 0 ) ) - H( p + ivec2( 1, 0 ) ) ) * b, ( H( p - ivec2( 0, 1 ) ) - H( p + ivec2( 0, 1 ) ) ) * b, 1. ) ); gl_FragColor = vec4( n * .5 + .5, 1. ); }' });
  NORM.q ??= (() => { const s = new THREE.Scene(), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), NORM.m); o.frustumCulled = false; s.add(o); return s; })();
  const rt = eski ?? new THREE.WebGLRenderTarget(bm.width, bm.height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: MAXA, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), e = R.getRenderTarget();
  NORM.m.uniforms.t.value = t; NORM.m.uniforms.b.value = bm.kucuk ? d.b / 2 : d.b; R.setRenderTarget(rt); R.render(NORM.q, NORM.c ??= new THREE.Camera()); R.setRenderTarget(e); t.dispose(); NORM.L.push([bm, d, rt]); return rt.texture;
}
// Telefon ekran kartı belleğini boşaltınca ImageBitmap'lerin içi de silinir: dokular gömülü veriden yeniden çözülür
const DKAYIT = []; // [gömülü veri, doku, yükseklik mi, tanım]
const dokuCoz = async (s, kck) => { if (!s) return null; const b = await webpBit(s); if (!kck || b.width <= 512) return b; const q = await createImageBitmap(b, { resizeWidth: b.width >> 1, resizeHeight: b.height >> 1, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); b.close(); q.kucuk = 1; return q; }; // telefonda doku belleği dörtte birine iner
async function dokuYenile() {
  const K = new Set(); for (const [s, src] of DKAYIT) { const b = await dokuCoz(s, src.kck); src.data?.close?.(); src.data = b; K.add(src); } for (const q of NORM.L) { const b = await dokuCoz(q[1].h, q[0].kck); q[0].close?.(); b.kck = q[0].kck; q[0] = b; }
  A.S.traverse(o => { for (const m of [].concat(o.material ?? [])) for (const t of Object.values(m)) if (t?.isTexture && K.has(t.source)) t.needsUpdate = true; });
}
async function JOBS(k, ...a) {
  const ad = JSON.stringify([k, ...a]), d = DOKU[ad]; if (!d) { console.error('Doku yok:', ad); return {}; }
  const kck = TELEFON(), [c, h, r] = await Promise.all([d.c, d.h, d.r].map(s => dokuCoz(s, kck))), o = {}, kur = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXA; if (d.s) t.repeat.set(1 / d.s[0], 1 / d.s[1]); if (d.rot) t.rotation = d.rot; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }, dk = (b, s) => { const t = new THREE.Texture(b); t.source.kck = kck; DKAYIT.push([s, t.source]); t.flipY = false; t.needsUpdate = true; return t; };
  if (d.tek) { const t = dk(c, d.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXA; return t; }
  if (c) o.map = kur(dk(c, d.c), true); if (r) o.roughnessMap = kur(dk(r, d.r)); if (h) h.kck = kck; if (h) o.normalMap = kur(normalUret(h, d)); return o;
}
