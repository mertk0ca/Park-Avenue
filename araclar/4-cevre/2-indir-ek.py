import urllib.request,urllib.parse,math,json,os,io,time
from PIL import Image
LAT,LON=37.79152177206637,29.003862436299578
def get(u,data=None):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,data=data,headers={'User-Agent':'terrain-fetch/1.0'}),timeout=180).read()
        except Exception as e: print('hata',e); time.sleep(6)
def tx(lat,lon,z): n=2**z; return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
def mozaik(url,z,km,ad):
    r=km*1000/(40075016.7*math.cos(math.radians(LAT))/2**z); cx,cy=tx(LAT,LON,z); x0,x1=int(cx-r),int(cx+r); y0,y1=int(cy-r),int(cy+r); print(ad,(x1-x0+1)*(y1-y0+1),'karo')
    m=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256))
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            b=get(url.format(z=z,x=x,y=y)); m.paste(Image.open(io.BytesIO(b)).convert('RGB'),((x-x0)*256,(y-y0)*256))
    m.save(ad+'.png'); json.dump(dict(z=z,x0=x0,y0=y0),open(ad+'.json','w'))
mozaik('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',12,16.6,'uydu12')
