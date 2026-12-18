"""Açılış ekranında sahne yüklenmeden görünen kareler: gerçek sahneden çekilir, src/kapak.json içine gömülür."""
import sys, json, base64, io
from pathlib import Path
from PIL import Image
from cdp import *
BAK = r'''window.bak=async(v)=>{const A=__ev,t=v[6]??0;A.lock=true;if(A.mode!=='walk')A.mod('walk');A.tod=A.todT=t+.001;A.todT=t;A.pos.set(v[0],v[1],v[2]);A.gy=v[1]-1.6;const dx=v[3]-v[0],dy=v[4]-v[1],dz=v[5]-v[2];A.yaw=Math.atan2(-dx,-dz);A.pitch=Math.atan2(dy,Math.hypot(dx,dz));A.still=true;A.kam=c=>{c.fov=v[7]??68;c.updateProjectionMatrix()};for(let i=0;i<60;i++)A.adim(.05);for(let i=0;i<14;i++){A.adim(0);A.ciz()}return A.R.domElement.toDataURL('image/jpeg',.92)}'''
SITE = r'''window.sit=async t=>{const A=__ev;A.lock=true;A.hq=true;A.lodK=1;if(A.mode!=='site')A.mod('site');A.siteKur();A.canli=false;A.basladi=false;A.tod=t+.001;A.todT=t;A.kam=null;for(let i=0;i<60;i++)A.adim(.05);for(let i=0;i<14;i++){A.adim(0);A.ciz()}return A.R.domElement.toDataURL('image/jpeg',.92)}'''
# Açılış görseli sahnenin ilk karesidir (site, sabah). K1 yatay pencereler için geniş (21:9), K2 dikey ekranlar için
out = {}
for ad, w, h in [('K1', 2520, 1080), ('K2', 810, 1620)]:
    e = Ed(w, h); e.js(SITE); u = e.js('await sit(0)'); e.kapat(); im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((w, h), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=78, method=6)
    out[ad] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(); print(ad, len(b.getvalue()) // 1024, 'KB')
(Path(__file__).parent.parent / 'src' / 'kapak.json').write_text(json.dumps(out))
