"""Prosedürel dokuları başsız tarayıcıda üretip WebP olarak src/doku.json içine yazar."""
import sys, json, base64, io, re, numpy as np
from pathlib import Path
from PIL import Image
from cdp import *
K = Path(__file__).parent; D = K.parent / 'src'; st = (D / '5-stiller.js').read_text(encoding='utf8')
(Path(KOK) / 'doku.html').write_text('<!DOCTYPE html><meta charset=utf8><script>const THREE={};</script><script>window.onload=0;' + (K / 'dokular.js').read_text(encoding='utf8').replace("const WORK = typeof document === 'undefined';", 'const WORK = true;') + '</script>', encoding='utf8')
e = Ed(400, 300, url='file:///' + KOK.replace('\\', '/') + '/doku.html', bekle=False); time.sleep(2)
al = lambda a, b: st[st.index(a):st.index(b, st.index(a))]
isler = e.js('(()=>{' + al('const PAL', 'const RUGS') + al('const RUGS', 'async function') + "const SHARED=['linen','boucle','velvet','leather','knit','plaster','leaf','beton'];const L=SHARED.map(k=>[k]);const JOBS=(...a)=>{L.push(a)};const P=PAL;[" + al("JOBS('wood', P.ceviz)", ']; all.forEach') + "];JOBS('grass');JOBS('wood', ['#b39a7c', '#92795d', '#63503c']);return JSON.stringify(L)})()")
isler = json.loads(isler); out = {}; top = 0
def webp(a, q): b = io.BytesIO(); Image.fromarray(a).save(b, 'WEBP', quality=q, method=6); return b.getvalue()
def al_(ad):
    n = e.js(f'__R.px.{ad}.length'); b = b''
    for o in range(0, n, 3000000): b += base64.b64decode(e.js(f"await new Promise(r=>{{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob([__R.px.{ad}.subarray({o},{min(n, o + 3000000)})]))}})"))
    return np.frombuffer(b, 'u1')
for i in isler:
    k, a = i[0], i[1:]; m = json.loads(e.js(f"(()=>{{window.__H=null;const r=window.__R=URET({json.dumps(k)},{json.dumps(a)});if(r.bm){{const c=document.createElement('canvas');c.width=r.bm.width;c.height=r.bm.height;const g=c.getContext('2d');g.drawImage(r.bm,0,0);window.__R={{w:c.width,h:c.height,px:{{map:g.getImageData(0,0,c.width,c.height).data}}}};return JSON.stringify({{w:c.width,h:c.height,tek:1,k:['map']}})}}return JSON.stringify({{w:r.w,h:r.h,s:[r.sx,r.sy],rot:r.rot,b:r.bump,hs:r.hs,k:Object.keys(r.px)}})}})()"))
    w, h = m['w'], m['h']; d = {}
    for ad in m['k']:
        p = al_(ad).reshape(h, w, 4)
        if ad == 'map': gri = np.abs(p[..., 0].astype(int) - p[..., 2]).max() < 2; d['c'] = webp(p[..., 0] if gri else p[..., :3], 92 if w * h > 4e5 else 90)
        elif ad == 'roughnessMap': d['r'] = webp(np.asarray(Image.fromarray(p[..., 0]).resize((w // 2, h // 2), Image.BOX)), 72)
        else: d['h'] = webp(p[..., 0], 90)
    top += sum(map(len, d.values())); print(k, w, h, {q: len(v) // 1024 for q, v in d.items()}, flush=True)
    d = {q: base64.b64encode(v).decode() for q, v in d.items()}
    if m.get('tek'): d['tek'] = 1
    else: d |= {'s': m['s'], 'rot': m['rot'], 'b': round(m['b'] * m['hs'], 4)}
    out[json.dumps(i, separators=(',', ':'), ensure_ascii=False)] = d
e.kapat(); (D / 'doku.json').write_text(json.dumps(out, ensure_ascii=False), encoding='utf8'); print('toplam', top // 1024, 'KB')
