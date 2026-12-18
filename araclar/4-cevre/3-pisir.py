"""Gerçek çevre verisi: yükseklik (AWS Terrain Tiles), uydu zemini (Sentinel-2 cloudless 2016, EOX, CC BY 4.0), yol/bina/yerler (OpenStreetMap, ODbL) -> src/cevre.json"""
import json,math,base64,io,os,sys,numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import map_coordinates,gaussian_filter,uniform_filter
LAT,LON=37.79152177206637,29.003862436299578; KX=111320*math.cos(math.radians(LAT)); KY=110996; OL=.0987; U0,V0=1445,700
PL=lambda la,lo:((lo-LON)*KX/OL+U0,-(la-LAT)*KY/OL+V0)
def kaynak(ad):
    j=json.load(open(ad+'.json')); a=np.asarray(Image.open(ad+'.png')).astype(np.float32); n=2**j['z']
    def f(u,v):
        lo=LON+(u-U0)*OL/KX; la=LAT-(v-V0)*OL/KY; return ((lo+180)/360*n-j['x0'])*256-.5,((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n-j['y0'])*256-.5
    return a,f
def izgara(R,n): s=np.linspace(-R,R,n)/OL; return np.meshgrid(900+s,700+s)
def yuk(ad,R,n,bl):
    a,f=kaynak(ad); h=a[...,0]*256+a[...,1]+a[...,2]/256-32768; h=gaussian_filter(h,bl); u,v=izgara(R,n); x,y=f(u,v); return map_coordinates(h,[y,x],order=1,mode='nearest')
N1=129; N2=129; h1=yuk('yk_yakin',1500,N1,1.6); h2=yuk('yk_uzak',15000,N2,1.2)
# site kenarındaki plan eğimiyle ortalama fark sıfırlanır
def egim(u,v):
    s=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); return -4.5*s(190,660,u)*s(60,520,v)
K=[(u,v) for u in range(-100,2001,150) for v in(-60,1560)]+[(u,v) for v in range(-60,1561,150) for u in(-100,2000)]
def oku(h,R,n,u,v): s=lambda q,c:((q-c)*OL+R)/(2*R)*(n-1); return map_coordinates(h,[[s(v,700)],[s(u,900)]],order=1)[0]
D=[oku(h1,1500,N1,u,v)-egim(u,v) for u,v in K]; ref=float(np.mean(D)); print('ref',ref,'kenar farki',round(min(D)-ref,1),round(max(D)-ref,1)); h1-=ref; h2-=ref
b16=lambda a,k:base64.b64encode(np.round(a*k).astype('<i2').tobytes()).decode()
# uydu
def uydu(ad,R,n,q,dosya):
    a,f=kaynak(ad); u,v=izgara(R,n); x,y=f(u,v); im=np.stack([map_coordinates(a[...,k],[y,x],order=3,mode='nearest') for k in range(3)],-1).clip(0,255)/255
    l=im.mean(-1,keepdims=True); bas=gaussian_filter(l[...,0],n/14)[...,None]; im=im*(.55+.45*.40/np.maximum(bas,.1)); im=im**.92 # parlaklık dengesi
    r,g,b=im[...,0:1],im[...,1:2],im[...,2:3]; kuru=np.clip((r-g)*7,0,1)*np.clip((.62-l)*3,0,1); yesil=np.concatenate([l*.86,l*1.04,l*.58],-1); im=im*(1-.62*kuru)+yesil*.62*kuru
    p=Image.fromarray((im.clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.2,70,0)); p.save(dosya); o=io.BytesIO(); p.save(o,'WEBP',quality=q,method=6); print(ad,len(o.getvalue())//1024,'KB'); return 'data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode(),im

from skimage.segmentation import slic,find_boundaries
HK=kaynak('yk_uzak'); H0=HK[0][...,0]*256+HK[0][...,1]+HK[0][...,2]/256-32768; HD=gaussian_filter(H0,1.1)-gaussian_filter(H0,7)
def zemin(ad,R,n,q,seg,karis,dosya): # uydu + parsel keskinliği: her parsel kendi ortalama tonunu alır, sırt ve vadi işlenir
    a,f=kaynak(ad); u,v=izgara(R,n); x,y=f(u,v); im=np.stack([map_coordinates(gaussian_filter(a[...,k],.6),[y,x],order=3,mode='nearest') for k in range(3)],-1).clip(0,255)/255
    l=im.mean(-1,keepdims=True); bas=gaussian_filter(l[...,0],n/14)[...,None]; im=(im*(.55+.45*.40/np.maximum(bas,.1)))**.92; l=im.mean(-1,keepdims=True)
    r,g,b=im[...,0:1],im[...,1:2],im[...,2:3]; kuru=np.clip((r-g)*7,0,1)*np.clip((.62-l)*3,0,1); im=im*(1-.6*kuru)+np.concatenate([l*.84,l*1.04,l*.58],-1)*.6*kuru; sn=None
    if seg:
        S=slic(im.astype(np.float32),n_segments=seg,compactness=3.2,sigma=1.2,start_label=0,channel_axis=-1,max_num_iter=8); c=np.bincount(S.ravel()); o=np.stack([np.bincount(S.ravel(),im[...,k].ravel())/c for k in range(3)],-1); rs=np.random.RandomState(3); ol=o.mean(-1,keepdims=True); yes=np.clip((o[:,1:2]-o[:,0:1]*.97)*9,0,1); o=o*(1+(rs.rand(len(o),1)-.5)*.16*yes)
        ds=np.abs(np.bincount(S.ravel(),(im.mean(-1).ravel()-ol[S.ravel(),0])**2)/c)**.5; k=karis*np.clip(1-ds*7,.15,1)[S][...,None]; im=im*(1-k)+o[S]*k; sn=find_boundaries(S,mode='inner'); im=im*(1-.16*(sn[...,None]*np.clip(yes,0,1)[S]))
    hx,hy=HK[1](u,v); d=map_coordinates(HD,[hy,hx],order=1,mode='nearest'); im=im*(1+.30*np.tanh(d/16))[...,None]
    if seg: # düz arazide parseller: bölge bölge dönen tarla dokusu
        g=a.mean(-1); st=np.sqrt(np.maximum(gaussian_filter(g*g,3)-gaussian_filter(g,3)**2,0)); sh=np.clip((map_coordinates(gaussian_filter(st,4),[y,x],order=1)-7.)/5,0,1); eg=np.clip(1.7-np.abs(d)/8,0,1); w=gaussian_filter(eg*(1-sh),2)
        X=(u-900)*OL; Y=(v-700)*OL; rs=np.random.RandomState(8); m_=int(R/210); cx=np.arange(-m_-2,m_+3); px=rs.rand(len(cx),len(cx),2)*.8-.4; best=np.full(X.shape,1e9); ii=np.zeros(X.shape,int); bx=np.floor(X/420).astype(int); by=np.floor(Y/420).astype(int); o_=m_+2
        for i in(-1,0,1):
            for j in(-1,0,1):
                gx=np.clip(bx+i+o_,0,len(cx)-1); gy_=np.clip(by+j+o_,0,len(cx)-1); dd=np.hypot(X-(bx+i+.5+px[gx,gy_,0])*420,Y-(by+j+.5+px[gx,gy_,1])*420); k=dd<best; best[k]=dd[k]; ii[k]=(gx*999+gy_)[k]
        an=(ii*7919%628)/100.; A_=X*np.cos(an)+Y*np.sin(an); B_=-X*np.sin(an)+Y*np.cos(an); en,by_=46.,92.; r0=np.floor(A_/en); B_=B_+((r0*37+ii)%11)*8.3; r1=np.floor(B_/by_); h=np.abs(np.sin(r0*12.9898+r1*78.233+ii*.731)*43758.5453)%1; h2=(h*57.3)%1; fa=np.minimum(A_/en-r0,1-(A_/en-r0))*en; fb=np.minimum(B_/by_-r1,1-(B_/by_-r1))*by_; ke=np.clip(1-np.minimum(fa,fb)/(2*R/n*1.1),0,1)
        L_=im.mean(-1,keepdims=True); tn=np.where((h<.42)[...,None],np.array([.86,1.05,.60]),np.where((h<.66)[...,None],np.array([1.0,1.08,.68]),np.where((h<.86)[...,None],np.array([1.20,1.08,.80]),np.array([.76,.92,.56])))); cz=1+.07*np.sign(np.sin((A_/en-r0)*en/ (2*R/n*3.2)*np.pi))*(h2>.45)
        pr=gaussian_filter(L_[...,0],6)[...,None]*tn*(.86+.28*h2)[...,None]*cz[...,None]; pr=pr*(1-.34*ke)[...,None]; k=(w*.72)[...,None]; im=im*(1-k)+pr*k; k=(gaussian_filter(sh*eg.clip(0,1),3)*.55)[...,None]; im=im*(1-k)+(.5*L_+.5*L_.mean())*np.array([.98,1.02,.86])*k; sn=sn|((ke>.5)&(w>.45))
    p=Image.fromarray((im.clip(0,1)*255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.6,60,0)); p.save(dosya); o=io.BytesIO(); p.save(o,'WEBP',quality=q,method=6); print(ad,dosya,len(o.getvalue())//1024,'KB',flush=True); return 'data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode(),im,sn
s1,im1,sn1=zemin('uydu14',3400,2048,66,9000,.80,'s1.png'); sm,im2,sn2=zemin('uydu14',8500,2048,60,16000,.72,'sm.png'); s2,_,_=zemin('uydu12',16000,768,72,0,0,'s2.png')
import glob
d=json.load(open('osm.json',encoding='utf8'))['elements']; var={(e['type'],e['id']) for e in d}
for f in glob.glob('b_*.json'):
    for e in json.load(open(f,encoding='utf8'))['elements']:
        if (e['type'],e['id']) not in var: var.add((e['type'],e['id'])); d.append(e)
print('osm',len(d))
def sade(p,e): # Douglas-Peucker
    if len(p)<3: return p
    a,b=np.array(p[0],float),np.array(p[-1],float); q=np.array(p,float); ab=b-a; L=np.hypot(*ab)
    m=np.hypot(*(q-a).T) if L<1e-6 else np.abs(ab[0]*(q[:,1]-a[1])-ab[1]*(q[:,0]-a[0]))/L; i=int(m.argmax()); return sade(p[:i+1],e)[:-1]+sade(p[i:],e) if m[i]>e else [p[0],p[-1]]
SN={'motorway':5,'trunk':5,'primary':5,'secondary':4,'tertiary':3,'primary_link':3,'secondary_link':3,'tertiary_link':2,'residential':1,'unclassified':1,'living_street':1,'construction':1,'service':0,'track':0}
PLAN=[[(-1957,1351),(-900,1345),(-100,1345),(640,1352),(860,1335),(1100,1262),(1400,1135),(1700,992),(1850,918)],[(1822,-900),(1826,-60),(1838,600),(1830,800),(1800,940)],[(-20,1345),(-30,2500)]]
def uz(p): 
    m=1e9
    for L in PLAN:
        for a,b in zip(L,L[1:]):
            dx,dy=b[0]-a[0],b[1]-a[1]; t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy))); m=min(m,math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t))
    return m
yol=[];yakin=[];ad=[]
for e in d:
    t=e.get('tags',{})
    if t.get('highway') in SN and 'geometry' in e:
        p=[PL(g['lat'],g['lon']) for g in e['geometry'] if g]; s=SN[t['highway']]
        if min(math.hypot(a-900,b-700) for a,b in p)*OL>7900: continue
        if e['id']==1462823014 or e['id']==1462823013: continue
        q=sade(p,6 if s<2 else 4); yol.append([s]+[round(c) for a in q for c in a])
        if s>0 and min(math.hypot(a-900,b-700) for a,b in p)*OL<800:
            # alan içinde kalan ardışık parçalar
            D=[]; 
            for a,b in zip(p,p[1:]):
                n=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])//40)); D+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
            D.append(p[-1]); k=[]
            for c in D+[None]:
                if c and abs(c[0]-900)<8400 and abs(c[1]-700)<8400 and not(-20<c[0]<1890 and 0<c[1]<1300): k.append(c)
                else:
                    if len(k)>3: yakin.append([s]+[round(x) for a in sade(k,3) for x in a])
                    k=[]
# temsilî mahalle sokakları: plandaki üç yol gerçek ağa bağlanır, araları sokaklarla örülür
EK=[(2,[(-30,2490),(-34,3300),(-30,4200),(-28,5060)]),(2,[(1883,-1195),(1890,-1900),(1892,-2900),(1888,-3870)]),(5,[(2890,425),(3300,300),(4300,170),(5400,235),(6373,325)]),
 (1,[(-1715,-760),(-900,-735),(200,-770),(1100,-745),(1884,-750)]),(1,[(-1690,-1760),(-700,-1735),(600,-1775),(1890,-1750)]),(1,[(-1668,-2800),(-700,-2775),(600,-2810),(1892,-2790)]),
 (1,[(-720,-735),(-700,-1735),(-715,-2775),(-700,-3880)]),(1,[(600,-760),(590,-1775),(606,-2810),(600,-3868)]),
 (1,[(1889,-1500),(2700,-1480),(3500,-1510),(4320,-1490)]),(1,[(1838,-380),(2700,-365),(3500,-395),(4310,-370)]),(1,[(1893,-2650),(2800,-2640),(3700,-2660),(4046,-2640)]),(1,[(3080,365),(3100,-390),(3085,-1490),(3105,-2645),(3100,-3720)]),(1,[(4300,170),(4310,-370),(4320,-1490),(4330,-2380)]),
 (1,[(-2040,2420),(-1000,2400),(-30,2410),(900,2430),(1500,2400),(2300,2385),(3010,2400)]),(1,[(-2080,3500),(-1000,3480),(-34,3500),(1500,3510),(3020,3490),(3560,3500)]),(1,[(1500,1085),(1508,1700),(1500,2400),(1510,3510),(1500,5180)]),(1,[(3000,400),(2990,1300),(3010,2400),(3020,3490),(3010,4600)]),(1,[(2996,1250),(3800,1270),(4700,1230),(5000,1480)]),(1,[(-1000,1350),(-1010,2400),(-1000,3480),(-1010,4950)])]
EKY=[]
for s,p in EK: L=[s]+[c for q in p for c in q]; yol.append(L); yakin.append(L); EKY.append(L)
print('yol',len(yol),sum(len(y) for y in yol)//2,'yakin',len(yakin))
bina=[];M=np.zeros((1024,1024),np.float32); kon=[]
for e in d:
    t=e.get('tags',{})
    if 'building' in t and 'geometry' in e:
        p=[PL(g['lat'],g['lon']) for g in e['geometry'] if g][:-1]; p=sade(p+[p[0]],8)[:-1] if len(p)>4 else p
        if len(p)<3: continue
        c=np.mean(p,0); A=abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1])))/2*OL*OL
        if A<30: continue
        k=t.get('building:levels'); r=abs(math.sin(c[0]*12.9+c[1]*7.3)*43758)%1
        try: k=int(float(k))
        except: k=2 if A<130 else (2 if A>2500 else 4+int(r*3)) 
        bina.append([min(k,16)]+[round(x) for a in p for x in a]); kon.append((c[0],c[1],math.sqrt(A)/OL*.62))
# uydudan yapılaşma: parlaklık ve yerel doku
a,f=kaynak('uydu'); g=a.mean(-1); st=np.sqrt(np.maximum(gaussian_filter(g*g,3)-gaussian_filter(g,3)**2,0)); u,v=izgara(3400,1024); x,y=f(u,v); S=map_coordinates(gaussian_filter(st,2.5),[y,x],order=1); B=map_coordinates(gaussian_filter(g,3),[y,x],order=1)
a,f=kaynak('uydu14'); g=a.mean(-1); st=np.sqrt(np.maximum(gaussian_filter(g*g,3)-gaussian_filter(g,3)**2,0)); u,v=izgara(8500,1024); x,y=f(u,v); S2=map_coordinates(gaussian_filter(st,2.5),[y,x],order=1); B2=map_coordinates(gaussian_filter(g,3),[y,x],order=1); SH2=uniform_filter((np.clip((B2-112)/26,0,1)*np.clip((S2-7)/6,0,1)).astype(np.float32),21); YS=np.clip((map_coordinates(gaussian_filter(a[...,1]-a[...,0],3),[y,x],order=1)-6)/8,0,1)
from collections import defaultdict
gr=defaultdict(list); ekle=lambda q:gr[(int(q[0]//300),int(q[1]//300))].append(q); [ekle(q) for q in kon]
def bos(u,v,r): return all(math.hypot(q[0]-u,q[1]-v)>q[2]+r for i in(-1,0,1) for j in(-1,0,1) for q in gr[(int(u//300)+i,int(v//300)+j)])
yg=defaultdict(list)
for y in yol:
    p=[(y[i],y[i+1]) for i in range(1,len(y),2)]
    for a,b in zip(p,p[1:]):
        n=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1])//45))
        for i in range(n+1): c=(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n); yg[(int(c[0]//200),int(c[1]//200))].append(c)
yo=lambda u,v:min([math.hypot(q[0]-u,q[1]-v) for i in(-1,0,1) for j in(-1,0,1) for q in yg[(int(u//200)+i,int(v//200)+j)]]+[999])
rs=np.random.RandomState(4); dol=[]; kom=defaultdict(int)
KU=np.array([q[:2] for q in kon])
def yapili(u,v):
    i=int(((v-700)*OL+3400)/6800*1023); j=int(((u-900)*OL+3400)/6800*1023)
    if not(0<=i<1024 and 0<=j<1024) or max(abs(u-900),abs(v-700))*OL>3150:
        i=int(((v-700)*OL+8500)/17000*1023); j=int(((u-900)*OL+8500)/17000*1023)
        if not(0<=i<1024 and 0<=j<1024): return 0
        return .95+SH2[i,j]*1.3 if YS[i,j]<.5 and SH2[i,j]>.30 else 0
    k=int((np.hypot(KU[:,0]-u,KU[:,1]-v)*OL<420).sum()); return 0 if k<4 else (B[i,j]-118)/30+(S[i,j]-7)/8+min(k,25)/28
yk=[]
for y in yakin: # yakın sokaklar: ayrıntılı evler
    p=[(y[i],y[i+1]) for i in range(1,len(y),2)]
    for a,b in zip(p,p[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1])
        if L<200: continue
        dx,dy=(b[0]-a[0])/L,(b[1]-a[1])/L; t=160
        while t<L-150:
            for q in(-1,1):
                o=195; u,v=a[0]+dx*t-dy*o*q,a[1]+dy*t+dx*o*q; R=math.hypot(u-900,v-700)*OL
                if R<230 or R>660 or yapili(u,v)<.75+rs.rand()*.5 or yo(u,v)<165 or not bos(u,v,150): continue
                yk.append([round(u),round(v),round(math.degrees(math.atan2(dx*q,dy*q)))]); ekle((u,v,150))
            t+=rs.uniform(320,420)
for y in EKY: # sitenin çevresindeki temsilî mahalle
    p=[(y[i],y[i+1]) for i in range(1,len(y),2)]
    for a,b in zip(p,p[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1]); dx,dy=(b[0]-a[0])/L,(b[1]-a[1])/L; t=170+rs.rand()*60
        while t<L-150:
            for q in(-1,1):
                o=200; u,v=a[0]+dx*t-dy*o*q,a[1]+dy*t+dx*o*q; R=math.hypot(u-880,v-680); ds=math.hypot(max(-60-u,0,u-1930),max(-60-v,0,v-1330))
                if R<1950 or ds<420 or rs.rand()<.10 or yo(u,v)<168 or not bos(u,v,155): continue
                yk.append([round(u),round(v),round(math.degrees(math.atan2(dx*q,dy*q)))]); ekle((u,v,155))
            t+=rs.uniform(330,430)
for y in yol:
    if y[0] not in(1,2,3): continue
    p=[(y[i],y[i+1]) for i in range(1,len(y),2)]; s=0
    for a,b in zip(p,p[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1]); 
        if L<60: continue
        dx,dy=(b[0]-a[0])/L,(b[1]-a[1])/L; t=rs.rand()*150+60
        while t<L-60:
            for s in(-1,1):
                w,h=rs.uniform(95,190)/2,rs.uniform(85,150)/2; o=75+h; u,v=a[0]+dx*t-dy*o*s,a[1]+dy*t+dx*o*s; R=math.hypot(u-900,v-700)*OL
                if R<640 or R>6900 or yapili(u,v)<1.15+rs.rand()*.7 or yo(u,v)<h+38 or not bos(u,v,max(w,h)*1.1): continue
                villa=rs.rand()<.22; k=2 if villa else int(rs.choice([3,4,5,5,6,7,8])); dol.append([round(u),round(v),round(math.degrees(math.atan2(dy,dx)))%180,round(w*.75 if villa else w),round(h*.75 if villa else h),k]); q=(u,v,max(w,h)); ekle(q)
            t+=rs.uniform(190,290) if R<3300 else rs.uniform(330,520)
dol=[q for q in dol if not(-2000<q[0]<4300 and -3800<q[1]<4900 and any(abs(q[0]-z[0])<230 and abs(q[1]-z[1])<230 for z in yk))]
# ağaçlar: orman ve park alanları, uydudaki koyu yeşil, tarla sınırları, sokak araları
from PIL import ImageDraw as ID
AL=Image.new('L',(2048,2048),0); ag_=ID.Draw(AL); T2=lambda p:(((p[0]-900)*OL+8500)/17000*2047,((p[1]-700)*OL+8500)/17000*2047); YG={'forest':250,'wood':230,'park':120,'orchard':150,'cemetery':130,'grass':70,'recreation_ground':80,'garden':120,'village_green':90}
for e in d:
    t=e.get('tags',{}); w=max([YG.get(t.get(k),0) for k in('landuse','leisure','natural')]+[0])
    if w and 'geometry' in e: ag_.polygon([T2(PL(g['lat'],g['lon'])) for g in e['geometry'] if g],fill=w)
AL=np.asarray(AL)/255.; l2=im2.mean(-1); gy=np.clip((im2[...,1]-np.maximum(im2[...,0],im2[...,2]))*14,0,1); koyu=np.clip((.40-gaussian_filter(l2,1.5))*6,0,1)*np.clip(.25+gy,0,1); SH=uniform_filter((np.clip((B2-112)/26,0,1)*np.clip((S2-7)/6,0,1)).astype(np.float32),9); SH=np.asarray(Image.fromarray(SH).resize((2048,2048)))
agac=[]
def dik(u,v,yl=58,bl=40):
    if -420<u<2300 and -420<v<1330 or math.hypot(u-900,v-700)<1250 or math.hypot((u-1120)/300,(v-1580)/180)<1 or yo(u,v)<yl or not bos(u,v,bl): return
    agac.append((round(u/4),round(v/4)))
for _ in range(420): # korular
    t=rs.rand()*6.283; R=1500+rs.rand()**.8*15500; cu,cv=900+math.cos(t)*R,700+math.sin(t)*R; n=rs.randint(9,34); sg=rs.uniform(90,300)
    for _ in range(n): dik(cu+rs.randn()*sg,cv+rs.randn()*sg*.7)
for _ in range(520): # tarla sınırında ağaç sıraları
    t=rs.rand()*6.283; R=1500+rs.rand()**.8*15500; cu,cv=900+math.cos(t)*R,700+math.sin(t)*R; a_=rs.choice([.05,1.6])+rs.randn()*.12; L=rs.uniform(500,1500); st=rs.uniform(52,95)
    for k in range(int(L/st)):
        if rs.rand()<.88: dik(cu+math.cos(a_)*k*st+rs.randn()*9,cv+math.sin(a_)*k*st+rs.randn()*9)
for y in yol+[]: # cadde ve sokak ağaçları
    p=[(y[i],y[i+1]) for i in range(1,len(y),2)]
    if y[0]<1 or min(math.hypot(a-900,b-700) for a,b in p)>30000: continue
    for a,b in zip(p,p[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1])
        if L<150: continue
        dx,dy=(b[0]-a[0])/L,(b[1]-a[1])/L; o=62+9*y[0]; t=rs.rand()*90
        while t<L:
            R=math.hypot(a[0]+dx*t-900,a[1]+dy*t-700)
            for q in(-1,1):
                if rs.rand()<(.75 if R<15000 else .30): dik(a[0]+dx*t-dy*o*q,a[1]+dy*t+dx*o*q,48,14)
            t+=rs.uniform(90,170)
rs.shuffle(agac); yer_=len(agac); print('yakin agac',yer_); ol=.95*AL+.42*koyu+.26*sn2+.16*SH+.012; R_=np.hypot(*np.meshgrid(np.linspace(-8500,8500,2048),np.linspace(-8500,8500,2048))); ol=ol*np.clip(1.15-R_/5600,.10,1)*(R_>250); p_=(ol/ol.sum()).ravel(); ix=rs.choice(ol.size,70000,p=p_); SN_={}
for n_ in ix:
    j,i=n_%2048,n_//2048; u=((j+rs.rand())/2047*17000-8500)/OL+900; v=((i+rs.rand())/2047*17000-8500)/OL+700
    if -120<u<2000 and -80<v<1580 or yo(u,v)<52 or not bos(u,v,22): continue
    agac.append((round(u/4),round(v/4)))
    if len(agac)>=yer_+30000: break
A1=agac[:yer_]; A2=agac[yer_:]; k=len(A1)/len(agac); agac=[]; i1=i2=0
while i1<len(A1) or i2<len(A2):
    if i2>=len(A2) or i1<len(A1) and i1<=k*(i1+i2): agac.append(tuple(A1[i1])); i1+=1
    else: agac.append(A2[i2]); i2+=1
print('agac',len(agac))
print('yakin ev',len(yk));print('bina',len(bina),'dolgu',len(dol), 'yakin dolgu',sum(math.hypot(q[0]-900,q[1]-700)*OL<650 for q in dol))
yer=[]
for e in d:
    t=e.get('tags',{}); n=t.get('name')
    if not n or not('amenity' in t or 'shop' in t or 'place' in t): continue
    c=(e['lat'],e['lon']) if 'lat' in e else ((lambda g:(sum(q['lat'] for q in g)/len(g),sum(q['lon'] for q in g)/len(g)))([q for q in e['geometry'] if q]) if 'geometry' in e else ((e['bounds']['minlat']+e['bounds']['maxlat'])/2,(e['bounds']['minlon']+e['bounds']['maxlon'])/2))
    u,v=PL(*c); yer.append([t.get('amenity') or t.get('shop') or t.get('place'),n,round(u),round(v),round(math.hypot(u-900,v-700)*OL)])
json.dump(sorted(yer,key=lambda q:q[4]),open('yer.json','w',encoding='utf8'),ensure_ascii=False)
adl=defaultdict(list)
for e in d:
    t=e.get('tags',{})
    if t.get('highway') in('primary','secondary','tertiary') and t.get('name'): adl[t['name']]+=[PL(g['lat'],g['lon']) for g in e['geometry'] if g]
for k,p in adl.items():
    q=min(p,key=lambda a:math.hypot(a[0]-900,a[1]-700)); 0 and print(k,round(q[0]),round(q[1]),round(math.hypot(q[0]-900,q[1]-700)*OL),len(p))
import heapq
G=defaultdict(dict); HIZ={5:60,4:50,3:42,2:34,1:26,0:12}
for e in d:
    t=e.get('tags',{}); s_=SN.get(t.get('highway'))
    if s_ is None or t.get('highway') in('construction','track') or 'geometry' not in e: continue
    p=[(round(PL(g['lat'],g['lon'])[0]),round(PL(g['lat'],g['lon'])[1])) for g in e['geometry'] if g]
    for a,b in zip(p,p[1:]):
        L=math.hypot(a[0]-b[0],a[1]-b[1])*OL; G[a][b]=(L,L/HIZ[s_])
        if t.get('oneway')!='yes' and t.get('junction')!='roundabout': G[b][a]=(L,L/HIZ[s_])
bas=min(G,key=lambda q:math.hypot(q[0]-1059,q[1]-1255)); DI={bas:(0,0,None)}; hp=[(0,0,bas,None)]; bit={}
while hp:
    z,L,n,o=heapq.heappop(hp)
    if n in bit: continue
    bit[n]=(z,L,o)
    for m,(l,c) in G[n].items():
        if m not in bit: heapq.heappush(hp,(z+c,L+l,m,n))
print('rota dugum',len(bit),len(G))
HED=dict(sehir=(15139,-20933),ted=(-21103,884),bahce=(11401,21560),server=(14744,17434),lutfi=(11116,7214),kutup=(14426,13211),adalet=(28999,16098),saglik=(37819,20281),denipol=(48593,15956),teras=(36598,36179),pekdemir=(13450,12976))
rota={}
for k,(u,v) in HED.items():
    n=min(bit,key=lambda q:math.hypot(q[0]-u,q[1]-v)); z,L,_=bit[n]; p=[]; m=n
    while m: p.append(m); m=bit[m][2]
    p=sade(p[::-1],8); p=[(1059,1255)]+p; rota[k]=[u,v,round(L)]+[round(c) for q in p for c in q]; rota[k].insert(3,round(z*3.6/60,1)); print(k,round(L),'m',round(z*3.6/60,1),'dk','son uzaklik',round(math.hypot(n[0]-u,n[1]-v)*OL),len(p))
def sikis(L): # değişken uzunluk: fark kodlu int16 -> base64
    o=[]
    for y in L: p=y[1:]; o+=[y[0],len(p)//2,p[0]//4,p[1]//4]; u,v=p[0]//4,p[1]//4; 
    return o
def paket(L,q=4):
    o=[]
    for y in L:
        p=[round(c/q) for c in y[1:]]; o+=[y[0]*256+len(p)//2,p[0],p[1]]
        for i in range(2,len(p)): o.append(p[i]-p[i-2])
    a=np.array(o); assert abs(a).max()<32767; return base64.b64encode(a.astype('<i2').tobytes()).decode()
out=dict(y1=b16(h1,50),y2=b16(h2,10),s1=s1,sm=sm,s2=s2,agac=base64.b64encode(np.array(agac).astype('<i2').tobytes()).decode(),yol=paket(yol,8),yakin=yakin,yk=yk,rota=rota,bina=paket(bina,4),dolgu=base64.b64encode((np.array(dol)/[2,2,1,1,1,1]).round().astype('<i2').tobytes()).decode())
from pathlib import Path; CIKTI=Path(__file__).resolve().parents[2]/'src'/'cevre.json'
json.dump(out,open(CIKTI,'w'),separators=(',',':')); print({k:len(v) if isinstance(v,str) else len(json.dumps(v)) for k,v in out.items()}, os.path.getsize(CIKTI)//1024)
# deneme haritası
from PIL import ImageDraw
m=Image.open('sm.png').resize((2000,2000)); g=ImageDraw.Draw(m); T=lambda u,v:(((u-900)*OL+8500)/17000*2000,((v-700)*OL+8500)/17000*2000); [m.putpixel(tuple(int(c) for c in T(a*4,b*4)),(20,120,30)) for a,b in agac if abs(a*4-900)*OL<8400 and abs(b*4-700)*OL<8400]
for y in yol: g.line([T(y[i],y[i+1]) for i in range(1,len(y),2)],fill=(200,195,185),width=1+y[0]//2)
for y in bina: g.polygon([T(y[i],y[i+1]) for i in range(1,len(y),2)],fill=(220,120,80))
for q in dol: x,y=T(q[0],q[1]); g.rectangle([x-2,y-2,x+2,y+2],fill=(240,220,120))
[g.ellipse([T(q[0],q[1])[0]-3,T(q[0],q[1])[1]-3,T(q[0],q[1])[0]+3,T(q[0],q[1])[1]+3],fill=(80,200,255)) for q in yk]; [g.line([T(r[i],r[i+1]) for i in range(4,len(r),2)],fill=(80,220,255),width=2) for r in rota.values()]; m.save('deneme.png')
