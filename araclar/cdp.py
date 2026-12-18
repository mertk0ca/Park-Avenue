import subprocess,os,time,json,urllib.request,base64,socket,struct,random,shutil
import tempfile
from pathlib import Path
SAYFA=(Path(__file__).resolve().parent.parent/'park-avenue-tur.html').as_uri()+'#hata=1'
KOK=os.path.join(tempfile.gettempdir(),'park-avenue-arac'); os.makedirs(KOK,exist_ok=True)
class Ed:
    def __init__(s,w=1440,h=860,on=None,url=SAYFA,mobil=False,bekle=True):
        e=next(p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',r'C:\Program Files\Microsoft\Edge\Application\msedge.exe'] if os.path.exists(p))
        s.port=random.randint(9400,9900); s.dir=os.path.join(KOK,f'ep{s.port}')
        s.p=subprocess.Popen([e,'--headless=new',f'--remote-debugging-port={s.port}','--user-data-dir='+s.dir,f'--window-size={w},{h}','--autoplay-policy=no-user-gesture-required','--mute-audio','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(60):
            try: t=[x for x in json.load(urllib.request.urlopen(f'http://127.0.0.1:{s.port}/json')) if x['type']=='page' and x['url']=='about:blank'][0]; break
            except Exception: time.sleep(.5)
        s.s=socket.create_connection(('127.0.0.1',s.port)); path=t['webSocketDebuggerUrl'].split(str(s.port),1)[1]
        s.s.sendall(f'GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{s.port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        b=b''
        while b'\r\n\r\n' not in b: b+=s.s.recv(1)
        s.i=0; s.log=[]; s.call('Page.enable'); s.call('Runtime.enable'); s.call('Emulation.setFocusEmulationEnabled',enabled=True)
        s.call('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=2 if mobil else 1,mobile=mobil)
        if mobil: s.call('Emulation.setTouchEmulationEnabled',enabled=True,maxTouchPoints=5)
        if on: s.call('Page.addScriptToEvaluateOnNewDocument',source=on)
        s.call('Page.navigate',url=url)
        if bekle: s.hazir()
    def hazir(s):
        for _ in range(240):
            if s.js('!!(window.__ev&&__ev.all)')is True: return
            time.sleep(.5)
        raise SystemExit('acilmadi '+str(s.log[-5:])+str(s.js("document.querySelector('#ltxt')?.textContent")))
    def rd(s,n):
        o=bytearray()
        while len(o)<n:
            q=s.s.recv(min(1<<20,n-len(o)))
            if not q: raise EOFError
            o+=q
        return bytes(o)
    def call(s,m,**pr):
        s.i+=1; d=json.dumps({'id':s.i,'method':m,'params':pr}).encode(); k=os.urandom(4); n=len(d)
        h=bytes([128|n]) if n<126 else (bytes([254])+struct.pack('>H',n) if n<65536 else bytes([255])+struct.pack('>Q',n))
        s.s.sendall(b'\x81'+h+k+bytes(c^k[j&3] for j,c in enumerate(d)))
        while True:
            o=b''
            while True:
                a=s.rd(2); n=a[1]&127
                if n==126:n=struct.unpack('>H',s.rd(2))[0]
                elif n==127:n=struct.unpack('>Q',s.rd(8))[0]
                o+=s.rd(n)
                if a[0]&128: break
            r=json.loads(o)
            if r.get('method') in('Runtime.consoleAPICalled','Runtime.exceptionThrown'):
                p=r['params']; s.log.append(p.get('type','hata')+': '+' '.join(str(x.get('value',x.get('description','')))[:300] for x in p.get('args',[]))+str(p.get('exceptionDetails',{}).get('exception',{}).get('description',''))[:400])
            if r.get('id')==s.i:
                if 'error' in r: raise RuntimeError(r['error'])
                return r['result']
    def js(s,t,u=600):
        r=s.call('Runtime.evaluate',expression=t,awaitPromise=True,returnByValue=True,replMode=True)
        if 'exceptionDetails' in r: raise RuntimeError(r['exceptionDetails'].get('exception',{}).get('description',r['exceptionDetails']['text']))
        return r['result'].get('value')
    def shot(s,ad):
        open(os.path.join(KOK,ad),'wb').write(base64.b64decode(s.call('Page.captureScreenshot',format='png')['data']))
    def kapat(s):
        try: s.call('Browser.close')
        except Exception: pass
        time.sleep(1.5)
        if s.p.poll() is None: s.p.terminate()
        time.sleep(.5); shutil.rmtree(s.dir,ignore_errors=True)
