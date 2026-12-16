// ---------- Sıcak modern lüks: tek renk paleti ve malzeme kütüphanesi ----------
const STIL = { warm: [1, .92, .83], lamp: 1.12, gok: 1.12, gunes: .55, sekme: 1.2, lamba: 5.5, poz: 1.05, uyum: .86, geceK: .7, gunIc: .125, gunLamba: .11 };
const T = {}; // paylaşılan dokular
const SHARED = ['linen', 'boucle', 'velvet', 'leather', 'knit', 'plaster', 'leaf', 'beton'];
const std = (o = {}, t = {}, k = THREE.MeshStandardMaterial) => { const { ns, ...r } = o, m = new k({ roughness: .8, ...t, ...r }); if (ns !== undefined) m.normalScale = new THREE.Vector2(ns, ns); return m; };
const basic = (r, g, b) => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(r, g, b); m.userData.noCast = true; return m; };
const sheen = (color, t, s, sr = .5, o = {}) => std({ color, roughness: .95, sheen: 1, sheenColor: new THREE.Color(s), sheenRoughness: sr, ...o }, t, THREE.MeshPhysicalMaterial);

const PAL = {
  wall: '#e7e1d6', ceil: '#f1ede5', panel: '#c3b8a9',
  parke: ['#7b6c5e', '#675a4d', '#4b4037'], zemin: ['#e0dad0', '#d3cbbf', '#ece7df'], ceviz: ['#75655a', '#5c4d42', '#392e27'], mese: ['#b7a38b', '#98836c', '#6b5947'],
  mermer: ['#ece8e1', '#ddd6cb', '#b3a596'], traverten: ['#dcd4c7', '#cdc3b4', '#ad9f8d'], duvarTas: ['#d5cdc1', '#c8beb0', '#b2a696'],
  bronz: '#b5a48c', koyu: '#312c28', dolap: '#a2968a', dolapUst: '#e9e5dd',
};
const RUGS = [['rug.dokuma', '#d8d0c4', '#a99d8e'], ['rug.yay', '#d3c8b8', '#b3a592'], ['rug.dokuma', '#968b80', '#5a514a']];
const ARTS = [['art.leke', '#e6dfd4', ['#4a2f26', '#c3a58c', '#b9ab9b'], 5], ['art.ink', '#e9e3d8', '#4b4038', '#a08a6c', 4], ['art.katman', '#d9d0c3', ['#b1a08d', '#eae3d8', '#857566'], 11], ['art.leke', '#ddd5c8', ['#6f6154', '#a58e77', '#cbbfae'], 12]];

// Yivli cam: dikey olukların ışığı kıran kenarları daha opak
const yivliCam = () => { const t = canvasTex(256, 4, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const x = (i % w) / 32 % 1, k = Math.pow(Math.abs(x * 2 - 1), 2.2), v = 60 + 175 * k + 45 * Math.exp(-(((x - .32) / .07) ** 2)); d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / .24, 1); return t; };

async function buildMaterials(tick) {
  const P = PAL, M = {}, all = [JOBS('wood', P.ceviz), JOBS('wood', P.mese), JOBS('plank', P.parke, .22, 5, .13), JOBS('tile', ['#d3ccc1', '#c6beb2', '#dfd9cf'], { w: 1.2, h: 1.2, off: 0, grout: '#a0978a', vein: .10 }), JOBS('tile', P.zemin, { w: .6, h: .6, off: 0, grout: '#a89e90', vein: .14 }),
    JOBS('tile', P.duvarTas, { w: .6, h: 1.2, off: 0, grout: '#b0a493', vein: .2 }), JOBS('marble', P.mermer, 2.4, { vein: .75, sharp: 22 }), JOBS('marble', P.traverten, 2.4, { vein: .5, sharp: 9, warp: .5 }), ...RUGS.map(r => JOBS(...r)), ...ARTS.map(r => JOBS(...r))]; all.forEach(p => p.then(() => tick(all.length)));
  const R_ = await Promise.all(all), [wood, wood2, fw, fs, fb, tile, marble, trav] = R_, rugs = R_.slice(8, 8 + RUGS.length), ar = R_.slice(8 + RUGS.length);
  const wl = c => std({ color: c, roughness: .96, ns: .38 }, T.plaster), two = { side: THREE.DoubleSide }, gl = { transparent: true, depthWrite: false };
  // yapı
  Object.assign(M, {
    wall: wl(P.wall), ceil: wl(P.ceil), facade: wl('#a2937f'), trim: std({ color: '#f1ebe1', roughness: .55 }), kesit: new THREE.MeshBasicMaterial({ color: '#8f8577' }), sill: std({ roughness: .35 }, marble), siva: std({ color: '#82766a', roughness: .9, ns: .7 }, T.beton),
    
    floorWood: std({ roughness: .58, ns: 1.15 }, fw), floorStone: std({ roughness: .5, ns: .8 }, fs), floorBath: std({ roughness: .46, ns: .6 }, fb), tile: std({ roughness: .34, ns: .7 }, tile),
    door: std({ color: '#f1eee8', roughness: .48 }), frame: std({ color: P.koyu, roughness: .45, metalness: .4 }),
    winGlass: std({ color: '#dfeaf0', transparent: true, opacity: .07, roughness: .02, depthWrite: false }), railGlass: std({ color: '#dfe9e4', opacity: .13, roughness: .02, ...gl }), glassEdge: std({ color: '#cfe0d8', roughness: .1, opacity: .8, ...gl }),
    stair: std({ roughness: .55, ns: 1 }, wood), stairBody: wl(P.wall), omurga: std({ color: '#ece6db', roughness: .62 }), bronz: std({ color: '#4a3d33', roughness: .38, metalness: .8 }),
  });
  // ahşap, taş, metal
  Object.assign(M, {
    wood: std({ roughness: .5, ns: .8 }, wood), wood2: std({ roughness: .55, ns: .85 }, wood2), marble: std({ roughness: .2 }, marble), stone: std({ roughness: .24 }, marble), splash: std({ roughness: .24 }, marble), travertine: std({ roughness: .42 }, trav),
    metal: std({ color: P.bronz, metalness: 1, roughness: .34 }), dark: std({ color: P.koyu, metalness: .45, roughness: .42 }), black: std({ color: '#211d1a', metalness: .3, roughness: .4 }), steel: std({ color: '#c9c6c0', metalness: 1, roughness: .3 }), alu: std({ color: '#c3bdb4', metalness: .9, roughness: .4 }), mirrorFrame: std({ color: '#77736d', metalness: .9, roughness: .3 }),
    cab: std({ color: P.dolap, roughness: .5 }), cabUp: std({ color: P.dolapUst, roughness: .5 }), panel: std({ color: P.panel, roughness: .6 }), cabIn: std({ color: '#4a4038', roughness: .9 }), hob: std({ color: '#0f0d0c', roughness: .08 }), hobRing: std({ color: '#75706a', roughness: .4 }),
  });
  // Düz boyalı, metal ve sırlı yüzeylere de ince kabartma: fırçalanmış metal çizgisi, lake dalgası, sır pürüzü
  { const fir = canvasTex(256, 256, (g, w) => { const d = g.createImageData(w, w), r = rng(61), H = new Float32Array(w); let v = 0; for (let y = 0; y < w; y++) { v = v * .55 + (r() - .5); H[y] = v + (r() < .03 ? (r() - .5) * 4 : 0); } for (let y = 0, i = 0; y < w; y++) for (let x = 0; x < w; x++, i += 4) { const n = (H[(y + 1) % w] - H[(y + w - 1) % w]) * .35 + (fbm(x / 40, y / 40, 6, 6, 3) - .5) * .2; d.data[i] = 128 + (fbm(x / 40, y / 40, 6, 6, 3) - .5) * 30; d.data[i + 1] = clamp(128 - n * 127, 0, 255); d.data[i + 2] = 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); fir.colorSpace = THREE.NoColorSpace; fir.wrapS = fir.wrapT = THREE.RepeatWrapping; fir.repeat.set(16, 16); const pn = T.plaster.normalMap, kab = (k, t, s) => { const m = M[k]; m.normalMap = t; m.normalScale = new THREE.Vector2(s, s); m.needsUpdate = true; };
    for (const k of ['metal', 'steel', 'alu', 'mirrorFrame', 'dark', 'frame']) kab(k, fir, .16); for (const [k, s] of [['cab', .12], ['cabUp', .12], ['panel', .14], ['door', .1], ['trim', .1], ['marble', .06], ['stone', .06], ['splash', .06], ['travertine', .45], ['sill', .08], ['black', .15]]) kab(k, pn, s); }
  // kumaşlar
  const up = (c, k) => new THREE.Color(c).multiplyScalar(k), fab = (c, t = 'linen', o = {}) => std({ color: up(c, t === 'knit' ? 1.45 : 1.38), roughness: .95, ns: .8, ...o }, T[t]);
  const bou = c => sheen(up(c, 1.35), T.boucle, '#ffffff', .8, { ns: 1, sheenColor: new THREE.Color(c).multiplyScalar(.3) }), vel = (c, s) => sheen(up(c, 1.38), T.velvet, s, .4, { roughness: .85, ns: .45, sheenColor: new THREE.Color(s).multiplyScalar(.35) }), lea = c => std({ color: up(c, 1.5), roughness: .52, ns: .6 }, T.leather);
  Object.assign(M, {
    sofa: bou('#e4ddd1'), sofa2: fab('#cfc5b7'), arm: bou('#d3c8b9'), deri: lea('#76594a'), deriK: lea('#5d4536'), pipe: fab('#a99a88'), cushA: vel('#857669', '#e0d2c2'), cushB: bou('#ece7de'), throw: fab('#8d7f73', 'knit'), throwK: fab('#5b5049', 'knit'), head: vel('#b4a798', '#efe6da'), headK: vel('#8b8074', '#ddd2c4'), headA: bou('#ddd6ca'), duvet: fab('#e6dfd4'), duvet2: fab('#b5aa9d'), linen: fab('#f4f0e9'), linen2: fab('#cfc6ba'),
    curtain: fab('#cdc4b8', 'linen', { ns: .5 }), towel: bou('#a99c8d'), towel2: bou('#ece6dc'), rugEdge: fab('#a99d8e'), runnerH: fab('#b9ad9e', 'knit'), mat: fab('#6f6257', 'knit'), accent: fab('#a4714f'), leatherTop: lea('#4a3a30'), basket: std({ color: '#b59a78', roughness: .95, ns: 1.4 }, T.knit),
  });
  M.sheer = std({ color: '#fdfaf5', transparent: true, opacity: .42, roughness: 1, ...two, depthWrite: false, emissive: '#ffffff', emissiveIntensity: .22, normalMap: T.linen.normalMap }); M.curtain.side = THREE.DoubleSide;
  // seramik, cam, bitki, küçük objeler
  Object.assign(M, {
    cer: std({ color: '#f5efe5', roughness: .25, ns: .07 }, { normalMap: T.plaster.normalMap }), cerD: std({ color: '#7d6c5c', roughness: .55, ns: .5 }, T.plaster), stoneware: std({ color: '#cbbca8', roughness: .7, ns: 1 }, T.plaster), porc: std({ color: "#fdfcf9", roughness: .1, ns: .05 }, { normalMap: T.plaster.normalMap }), tray: std({ color: '#e6ddd0', roughness: .5, ns: .15 }, { normalMap: T.plaster.normalMap }),
    glass: std({ color: '#f2f6f4', opacity: .2, roughness: .03, metalness: .1, ...gl }), glassTint: std({ color: '#bda88c', opacity: .42, roughness: .05, ...gl }), glassCab: std({ color: '#8a6f57', opacity: .3, roughness: .08, ...gl }), glassDk: std({ color: '#1a1714', roughness: .08, metalness: .3 }), water: std({ color: '#e6f0ee', opacity: .3, roughness: .02, ...gl }),
    paper: std({ color: '#f3eee4', roughness: .95, ns: .3 }, { normalMap: T.linen.normalMap }), wax: std({ color: '#f5ecdc', roughness: .6, emissive: '#ffb45e', emissiveIntensity: .1 }), coffeeLiq: std({ color: '#3a2114', roughness: .2 }), soil: std({ color: '#3b2c21', roughness: 1 }), bark: std({ color: '#75614d', roughness: 1 }), stem: std({ color: '#7c8560', roughness: .8 }),
    leafA: std({ color: '#6c8058', roughness: .5, ...two }, T.leaf), leafB: std({ color: '#98a184', roughness: .75, ...two }, T.leaf), dry: std({ color: '#d8c6a8', roughness: 1, ...two }), fruit1: std({ color: '#a9ab5c', roughness: .45 }), fruit2: std({ color: '#b9a05a', roughness: .4 }), bread: std({ color: '#b98a56', roughness: .85 }), oil: std({ color: '#b99a3c', roughness: .1 }),
    book1: std({ color: '#e3d9ca', roughness: .8 }), book2: std({ color: '#b7a793', roughness: .8 }), book3: std({ color: '#8b7764', roughness: .8 }), book4: std({ color: '#cfc2b0', roughness: .8 }), screen: std({ color: '#0e0d0c', roughness: .22, metalness: 0 }),
  });
  // ışık yayan yüzeyler
  const w = STIL.warm, e = (k, d = 'EV_LAMP') => { const m = std({ color: '#ded5c7', roughness: .45, emissive: '#ffffff' }); m.emissive.setRGB(w[0], w[1], w[2], THREE.LinearSRGBColorSpace); m.emissiveIntensity = k; if (d) m.defines[d] = ''; m.userData.noCast = true; return m; };
  M.emW = e(4.5); M.emStrip = e(3.2); M.emSoft = e(1.8); M.emSpot = e(4.5); M.emStair = e(2.6, null); M.emStair.emissive.setRGB(1, .70, .42, THREE.LinearSRGBColorSpace); M.emLamba = e(.55, null); M.emLamba.emissive.setRGB(1, .80, .58, THREE.LinearSRGBColorSpace); { const t = canvasTex(8, 64, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); for (let i = 0; i <= 16; i++) { const u = i / 16, v = Math.round(255 * Math.pow(1 - u, 1.7) * smooth(0, .12, u)); d.addColorStop(u, `rgb(${v},${v},${v})`); } g.fillStyle = d; g.fillRect(0, 0, w, h); }); M.isima = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); M.isima.color.setRGB(1 * .34, .70 * .34, .42 * .34, THREE.LinearSRGBColorSpace); M.isima.userData.noCast = true; } M.flame = basic(5, 2.8, 1);
  M.shade = std({ color: '#f3eadb', roughness: 1, ...two, emissive: new THREE.Color(...w), emissiveIntensity: .7, normalMap: T.linen.normalMap }); M.shade.userData.noCast = true; M.shade.defines.EV_LAMP = ''; M.winGlass.defines.EV_GLASS = ''; for (const k of ['floorWood', 'floorStone', 'floorBath']) M[k].defines.EV_FLOOR = '';
  M.screen2 = new THREE.MeshBasicMaterial({ map: canvasTex(320, 200, (g, a, b) => { const gr = g.createLinearGradient(0, 0, a, b); gr.addColorStop(0, '#cdbfad'); gr.addColorStop(1, '#8f7c69'); g.fillStyle = gr; g.fillRect(0, 0, a, b); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(30, 30, 120, 10); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) g.fillRect(30, 60 + i * 20, 90 + (i * 47) % 130, 6); }) });
  rugs.forEach((t, i) => { M['rug' + (i + 1)] = std({ map: t, roughness: 1, normalMap: T.rugN, ns: .9 }); }); ar.forEach((t, i) => { M['art' + (i + 1)] = std({ map: t, roughness: .8 }); });
  for (const [k, m] of Object.entries(M)) { m.name = k; if (m.isMeshStandardMaterial && !m.transparent && m.roughness < .47 && !/^(wall|ceil|facade|trim|frame|floor|em|shade)/.test(k)) m.defines.EV_IC = ''; } /* yalnız içeride duran parlak yüzeyler: odayı yansıtır */
  return M;
}
// Bahçe ve dış mekân (temsilî)
async function gardenMaterials() {
  const [gr, dk] = await Promise.all([JOBS('grass'), JOBS('wood', ['#b39a7c', '#92795d', '#63503c'])]);
  const yap = std({ roughness: .75, alphaTest: .45, side: THREE.DoubleSide, emissive: '#b9cf7a', emissiveIntensity: .1 }); return { grass: std({ roughness: 1 }, gr), yaprak: yap, cekirdek: std({ color: '#2c3820', roughness: 1 }), deck: std({ roughness: .75, ns: .6, color: '#d8cfc2' }, dk), bark: std({ color: '#6b5947', roughness: 1 }), outCush: std({ color: '#e8e0d2', roughness: .95 }, T.linen), stem: std({ color: '#6f8052' }), leafB: std({ color: '#8b9c78', side: THREE.DoubleSide }, T.leaf), leafA: std({ color: '#5f7f4a', side: THREE.DoubleSide }, T.leaf), soil: std({ color: '#3b2c21' }), travertine: std({ color: '#d8ccba', roughness: .6 }), dark: std({ color: '#3d342c', roughness: .5 }), cerD: std({ color: '#5d5044', roughness: .8 }), metal: std({ color: '#3d342c', metalness: .4, roughness: .5 }), blob: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }) };
}
