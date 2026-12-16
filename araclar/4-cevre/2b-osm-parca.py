import urllib.request,urllib.parse,json,time
LAT,LON=37.79152177206637,29.003862436299578
def sor(q,ad):
    for mir in ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter']:
        for i in range(3):
            try:
                b=urllib.request.urlopen(urllib.request.Request(mir,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'terrain-fetch/1.0'}),timeout=200).read(); d=json.loads(b)
                if d.get('elements'): json.dump(d,open(ad,'w',encoding='utf8')); print(ad,mir.split('/')[2],len(b),len(d['elements']),d.get('remark')); return d['elements']
                print('bos',mir,b[:300])
            except Exception as e: print('hata',mir.split('/')[2],str(e)[:200]); 
            time.sleep(12)
from collections import Counter
for ad,ic in [('o_yol.json',f'way["highway"~"motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|service|track"](around:8800,{LAT},{LON});'),('o_bina.json',f'way["building"](around:7200,{LAT},{LON});'),('o_alan.json',f'way["landuse"](around:8500,{LAT},{LON});way["leisure"](around:8500,{LAT},{LON});way["natural"](around:8500,{LAT},{LON});')]:
    d=sor(f'[out:json][timeout:170];({ic});out geom;',ad)
    if d: print(Counter(next((k+'='+e['tags'][k] for k in('landuse','leisure','natural') if k in e.get('tags',{})),'-') for e in d).most_common(25))
    time.sleep(5)
