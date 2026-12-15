// ---------- Sıcak modern lüks: tek renk paleti ve malzeme kütüphanesi ----------
const STIL = { warm: [1, .875, .735], lamp: 1.12, gok: 1, gunes: .55, sekme: 1.2, lamba: 5.5, poz: .9, uyum: .86, geceK: .7 };
const T = {}; // paylaşılan dokular
const SHARED = ['linen', 'boucle', 'velvet', 'leather', 'knit', 'plaster', 'leaf'];
const std = (o = {}, t = {}, k = THREE.MeshStandardMaterial) => { const { ns, ...r } = o, m = new k({ roughness: .8, ...t, ...r }); if (ns !== undefined) m.normalScale = new THREE.Vector2(ns, ns); return m; };
const basic = (r, g, b) => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(r, g, b); m.userData.noCast = true; return m; };
const sheen = (color, t, s, sr = .5, o = {}) => std({ color, roughness: .95, sheen: 1, sheenColor: new THREE.Color(s), sheenRoughness: sr, ...o }, t, THREE.MeshPhysicalMaterial);

const PAL = {
  wall: '#ece5da', ceil: '#f8f4ed', acc: ['#b9aa98', '#a89887', '#c3b6a5', '#cbbfaf', '#b4a696'], wc: '#a39483',
  parke: ['#cdb495', '#b39673', '#8a6f52'], zemin: ['#d2c8ba', '#c3b8a8', '#e3dbce'], ceviz: ['#8a674b', '#694a34', '#44301f'], mese: ['#c9a981', '#ad8a62', '#80613f'],
  mermer: ['#f0ebe2', '#e1d8ca', '#a8967f'], traverten: ['#ddd1bf', '#cbbca6', '#a48f76'], duvarTas: ['#ddd4c6', '#cfc4b4', '#b3a38f'],
  bronz: '#b3946b', koyu: '#3d342c', dolap: '#b5a796', dolapUst: '#e6ddcf',
};
const RUGS = [['rug.abstract', '#ddd4c5', '#cbbfae', '#b5a794'], ['rug.cizgi', '#ddd3c3', '#c8bba8'], ['rug.cizgi', '#cfc3b2', '#b9ab98']];
const ARTS = [['art.katman', '#e9e1d4', ['#cbbba6', '#a8937c', '#ded2c0'], 3], ['art.ink', '#eee7db', '#6b5a4a', '#b3946b', 4], ['art.katman', '#d9ccba', ['#b09c85', '#efe7da', '#8d7763'], 11], ['art.ink', '#e6ddcf', '#8a7763', '#5b4a3c', 33], ['art.katman', '#efe8dd', ['#d5c8b5', '#bda98f', '#97826b'], 21]];

async function buildMaterials(tick) {
  const P = PAL, M = {}, all = [JOBS('wood', P.ceviz), JOBS('wood', P.mese), JOBS('herring', P.parke, .09, 6, .07), JOBS('tile', P.zemin, { w: 1.2, h: 1.2, off: 0, grout: '#a89e90', vein: .16 }), JOBS('tile', P.zemin, { w: .6, h: .6, off: 0, grout: '#a89e90', vein: .14 }),
    JOBS('tile', P.duvarTas, { w: .6, h: 1.2, off: 0, grout: '#b0a493', vein: .2 }), JOBS('marble', P.mermer, 2.4, { vein: .75, sharp: 22 }), JOBS('marble', P.traverten, 2.4, { vein: .5, sharp: 9, warp: .5 }), ...RUGS.map(r => JOBS(...r)), ...ARTS.map(r => JOBS(...r))]; all.forEach(p => p.then(() => tick(all.length)));
  const R_ = await Promise.all(all), [wood, wood2, fw, fs, fb, tile, marble, trav] = R_, rugs = R_.slice(8, 8 + RUGS.length), ar = R_.slice(8 + RUGS.length);
  const wl = c => std({ color: c, roughness: .96, ns: .38 }, T.plaster), two = { side: THREE.DoubleSide }, gl = { transparent: true, depthWrite: false };
  // yapı
  Object.assign(M, {
    wall: wl(P.wall), ceil: wl(P.ceil), facade: wl('#a2937f'), trim: std({ color: '#f1ebe1', roughness: .55 }), kesit: new THREE.MeshBasicMaterial({ color: '#8f8577' }), sill: std({ roughness: .35 }, marble),
    wcWall: wl(P.wc), acc3: wl(P.acc[0]), acc5: wl(P.acc[1]), acc7: wl(P.acc[2]), acc8: wl(P.acc[3]), acc9: wl(P.acc[4]),
    floorWood: std({ roughness: .56, ns: .75 }, fw), floorStone: std({ roughness: .4, ns: .6 }, fs), floorBath: std({ roughness: .46, ns: .6 }, fb), tile: std({ roughness: .34, ns: .7 }, tile),
    door: std({ color: '#e9e1d4', roughness: .5 }), frame: std({ color: P.koyu, roughness: .45, metalness: .4 }),
    winGlass: std({ color: '#dfeaf0', transparent: true, opacity: .07, roughness: .02, depthWrite: false }), railGlass: std({ color: '#e6ece8', opacity: .13, roughness: .03, ...gl }), glassEdge: std({ color: '#b9cdc3', roughness: .15, opacity: .75, ...gl }),
    stair: std({ roughness: .48, ns: .8 }, wood), stairBody: wl('#efe8dd'),
  });
  // ahşap, taş, metal
  Object.assign(M, {
    wood: std({ roughness: .46, ns: .85 }, wood), wood2: std({ roughness: .55, ns: .85 }, wood2), marble: std({ roughness: .2 }, marble), stone: std({ roughness: .24 }, marble), splash: std({ roughness: .24 }, marble), travertine: std({ roughness: .42 }, trav),
    metal: std({ color: P.bronz, metalness: 1, roughness: .34 }), dark: std({ color: P.koyu, metalness: .45, roughness: .42 }), black: std({ color: '#211d1a', metalness: .3, roughness: .4 }), steel: std({ color: '#c9c6c0', metalness: 1, roughness: .3 }), alu: std({ color: '#c3bdb4', metalness: .9, roughness: .4 }), mirrorFrame: std({ color: '#d4cfc6', metalness: .6, roughness: .4 }),
    cab: std({ color: P.dolap, roughness: .5 }), cabUp: std({ color: P.dolapUst, roughness: .5 }), cabIn: std({ color: '#4a4038', roughness: .9 }), hob: std({ color: '#0f0d0c', roughness: .08 }), hobRing: std({ color: '#75706a', roughness: .4 }),
  });
  // Düz boyalı, metal ve sırlı yüzeylere de ince kabartma: fırçalanmış metal çizgisi, lake dalgası, sır pürüzü
  { const fir = canvasTex(256, 256, (g, w) => { const d = g.createImageData(w, w), r = rng(61), H = new Float32Array(w); let v = 0; for (let y = 0; y < w; y++) { v = v * .55 + (r() - .5); H[y] = v + (r() < .03 ? (r() - .5) * 4 : 0); } for (let y = 0, i = 0; y < w; y++) for (let x = 0; x < w; x++, i += 4) { const n = (H[(y + 1) % w] - H[(y + w - 1) % w]) * .35 + (fbm(x / 40, y / 40, 6, 6, 3) - .5) * .2; d.data[i] = 128 + (fbm(x / 40, y / 40, 6, 6, 3) - .5) * 30; d.data[i + 1] = clamp(128 - n * 127, 0, 255); d.data[i + 2] = 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); fir.colorSpace = THREE.NoColorSpace; fir.wrapS = fir.wrapT = THREE.RepeatWrapping; fir.repeat.set(3, 3); const pn = T.plaster.normalMap, kab = (k, t, s) => { const m = M[k]; m.normalMap = t; m.normalScale = new THREE.Vector2(s, s); m.needsUpdate = true; };
    for (const k of ['metal', 'steel', 'alu', 'mirrorFrame', 'dark', 'frame']) kab(k, fir, .32); for (const [k, s] of [['cab', .12], ['cabUp', .12], ['door', .1], ['trim', .1], ['marble', .06], ['stone', .06], ['splash', .06], ['travertine', .45], ['sill', .08], ['black', .15]]) kab(k, pn, s); }
  // kumaşlar
  const up = (c, k) => new THREE.Color(c).multiplyScalar(k), fab = (c, t = 'linen', o = {}) => std({ color: up(c, t === 'knit' ? 1.45 : 1.38), roughness: .95, ns: .8, ...o }, T[t]);
  const bou = c => sheen(up(c, 1.35), T.boucle, '#ffffff', .8, { ns: 1, sheenColor: new THREE.Color(c).multiplyScalar(.3) }), vel = (c, s) => sheen(up(c, 1.38), T.velvet, s, .4, { roughness: .85, ns: .45, sheenColor: new THREE.Color(s).multiplyScalar(.35) }), lea = c => std({ color: up(c, 1.5), roughness: .52, ns: .6 }, T.leather);
  Object.assign(M, {
    sofa: bou('#ded4c4'), sofa2: fab('#b5a695'), arm: bou('#cbbca8'), chair: vel('#b3a290', '#f3e6d4'), pipe: fab('#a99a88'), cushA: vel('#8f7b68', '#e8d3bb'), cushB: bou('#eee6d9'), cushC: fab('#c7b59e'), throw: fab('#bfae99', 'knit'), head: vel('#b9a997', '#f3e6d4'), duvet: fab('#e9e1d4'), duvet2: fab('#d6cabb'), linen: fab('#f7f2e9'), linen2: fab('#cfc2b1'),
    curtain: fab('#c5b8a6', 'linen', { ns: .5 }), towel: bou('#b3a391'), towel2: bou('#eee6d9'), napkin: fab('#b8a894'), rugEdge: fab('#b9ab98'), runnerH: bou('#c4b6a3'), mat: fab('#8f7e6b', 'knit'), accent: vel('#a18469', '#ecd3b4'), leatherTop: lea('#6f5642'), basket: std({ color: '#b59a78', roughness: .95, ns: 1.4 }, T.knit), basketIn: fab('#e9e1d4'),
  });
  M.sheer = std({ color: '#fffaf1', transparent: true, opacity: .42, roughness: 1, ...two, depthWrite: false, emissive: '#ffffff', emissiveIntensity: .22, normalMap: T.linen.normalMap }); M.curtain.side = THREE.DoubleSide;
  // seramik, cam, bitki, küçük objeler
  Object.assign(M, {
    cer: std({ color: '#f5efe5', roughness: .25, ns: .07 }, { normalMap: T.plaster.normalMap }), cerD: std({ color: '#7d6c5c', roughness: .55, ns: .5 }, T.plaster), stoneware: std({ color: '#cbbca8', roughness: .7, ns: 1 }, T.plaster), porc: std({ color: '#f8f6f1', roughness: .12, ns: .05 }, { normalMap: T.plaster.normalMap }), tray: std({ color: '#e6ddd0', roughness: .5, ns: .15 }, { normalMap: T.plaster.normalMap }),
    glass: std({ color: '#f2f6f4', opacity: .2, roughness: .03, metalness: .1, ...gl }), glassTint: std({ color: '#bda88c', opacity: .42, roughness: .05, ...gl }), glassCab: std({ color: '#d9c3a3', opacity: .18, roughness: .2, ...gl }), glassDk: std({ color: '#1a1714', roughness: .08, metalness: .3 }), water: std({ color: '#e6f0ee', opacity: .3, roughness: .02, ...gl }),
    paper: std({ color: '#f3eee4', roughness: .95, ns: .3 }, { normalMap: T.linen.normalMap }), wax: std({ color: '#f5ecdc', roughness: .6, emissive: '#ffb45e', emissiveIntensity: .1 }), coffeeLiq: std({ color: '#3a2114', roughness: .2 }), soil: std({ color: '#3b2c21', roughness: 1 }), bark: std({ color: '#75614d', roughness: 1 }), stem: std({ color: '#7c8560', roughness: .8 }),
    leafA: std({ color: '#6c8058', roughness: .5, ...two }, T.leaf), leafB: std({ color: '#98a184', roughness: .75, ...two }, T.leaf), dry: std({ color: '#d8c6a8', roughness: 1, ...two }), fruit1: std({ color: '#a9ab5c', roughness: .45 }), fruit2: std({ color: '#b9a05a', roughness: .4 }), bread: std({ color: '#b98a56', roughness: .85 }), oil: std({ color: '#b99a3c', roughness: .1 }),
    book1: std({ color: '#e3d9ca', roughness: .8 }), book2: std({ color: '#b7a793', roughness: .8 }), book3: std({ color: '#8b7764', roughness: .8 }), book4: std({ color: '#cfc2b0', roughness: .8 }), screen: std({ color: '#0e0d0c', roughness: .22, metalness: 0 }),
  });
  // ışık yayan yüzeyler
  const w = STIL.warm, e = (k, d = 'EV_LAMP') => { const m = std({ color: '#ded5c7', roughness: .45, emissive: '#ffffff' }); m.emissive.setRGB(w[0], w[1], w[2], THREE.LinearSRGBColorSpace); m.emissiveIntensity = k; if (d) m.defines[d] = ''; m.userData.noCast = true; return m; };
  M.emW = e(4.5); M.emStrip = e(3.2); M.emSoft = e(1.8); M.emSpot = e(4.5); M.emStair = e(2.4, null); M.flame = basic(5, 2.8, 1);
  M.shade = std({ color: '#f3eadb', roughness: 1, ...two, emissive: new THREE.Color(...w), emissiveIntensity: .7, normalMap: T.linen.normalMap }); M.shade.userData.noCast = true; M.shade.defines.EV_LAMP = ''; M.winGlass.defines.EV_GLASS = ''; for (const k of ['floorWood', 'floorStone', 'floorBath']) M[k].defines.EV_FLOOR = '';
  M.screen2 = new THREE.MeshBasicMaterial({ map: canvasTex(320, 200, (g, a, b) => { const gr = g.createLinearGradient(0, 0, a, b); gr.addColorStop(0, '#cdbfad'); gr.addColorStop(1, '#8f7c69'); g.fillStyle = gr; g.fillRect(0, 0, a, b); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(30, 30, 120, 10); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) g.fillRect(30, 60 + i * 20, 90 + (i * 47) % 130, 6); }) });
  rugs.forEach((t, i) => { M['rug' + (i + 1)] = std({ map: t, roughness: 1, normalMap: T.rugN, ns: .9 }); }); ar.forEach((t, i) => { M['art' + (i + 1)] = std({ map: t, roughness: .8 }); });
  for (const [k, m] of Object.entries(M)) m.name = k;
  return M;
}
// Bahçe ve dış mekân (temsilî)
async function gardenMaterials() {
  const [gr, dk] = await Promise.all([JOBS('grass'), JOBS('wood', ['#b39a7c', '#92795d', '#63503c'])]);
  const yap = std({ roughness: .75, alphaTest: .45, side: THREE.DoubleSide, emissive: '#b9cf7a', emissiveIntensity: .1 }); return { grass: std({ roughness: 1 }, gr), yaprak: yap, cekirdek: std({ color: '#2c3820', roughness: 1 }), deck: std({ roughness: .75, ns: .6, color: '#d8cfc2' }, dk), bark: std({ color: '#6b5947', roughness: 1 }), outCush: std({ color: '#e8e0d2', roughness: .95 }, T.linen), stem: std({ color: '#6f8052' }), leafB: std({ color: '#8b9c78', side: THREE.DoubleSide }, T.leaf), leafA: std({ color: '#5f7f4a', side: THREE.DoubleSide }, T.leaf), soil: std({ color: '#3b2c21' }), travertine: std({ color: '#d8ccba', roughness: .6 }), dark: std({ color: '#3d342c', roughness: .5 }), cerD: std({ color: '#5d5044', roughness: .8 }), metal: std({ color: '#3d342c', metalness: .4, roughness: .5 }), blob: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }) };
}
