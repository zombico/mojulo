import http.server as http,subprocess,contextlib,secrets,re,gc,sys,time,tempfile,json,base64,os,hashlib
from pathlib import Path as P

N=int(sys.argv[1])
mode=sys.argv[2]
root=P(mode+str(N))
root.mkdir(exist_ok=True);P('tmp').mkdir(exist_ok=True)
def prepare():
 src=P(os.environ['SURVEY']).read_bytes()
 assert hashlib.sha256(src).hexdigest()=='7742006f2d6caa22496cf86c1873daa1569dbf5e76854fcf1c813dc5ec5d26f9'
 def split(m):
  name=m[1].decode()
  if name.endswith('jpg'):P('tmp/'+name).write_bytes(base64.b64decode(m[2]))
  return b'"'+m[1]+b'":""'
 src=re.sub(rb'"([a-z]+\.(?:jpg|mp3))":"([^"]*)"',split,src)
 src=src.replace(b'Uint8Array.from(atob(DATA[s]),v=>v.charCodeAt(0))',b'Uint8Array.fromBase64(DATA[s])')
 src=src.replace(b"im.src='data:image/jpeg;base64,'+DATA[f+'.jpg']",b"im.src='/'+f+'.jpg'")
 if os.environ.get('SMALL_TEXTURES')=='1':
  from PIL import Image
  src=src.replace(b'resolution:2048,range:3100',b'resolution:1024,range:3100')
  for p in P('tmp').glob('*.jpg'):
   im=Image.open(p)
   im.thumbnail((512,512));im.save(p,quality=90)
 delim=b"}catch(e){document.querySelector('#loading')"
 assert src.count(delim)==1

 src=src.replace(b'actors=null;',b'actors=null;window.gc?.();').replace(b' daylight.update()',b' if(lastCut===null)window.gc?.();daylight.update()')
 src=src.replace(b'<script type=module>',b'''<script>window.addEventListener("error",e=>fetch(location.pathname,{method:"POST",body:JSON.stringify({error:e.message,line:e.lineno})}));</script><script type=module>''')
 js=b'\n'.join(P(f'r{i}.js').read_bytes() for i in range(1,N+1))
 js+=('\n const passes=['+','.join('r'+str(i) for i in range(1,N+1))+']\n').encode()+P('shot.js').read_bytes()
 if mode=="exact":js=js.replace(b".96).split",b".951).split")
 P('tmp/world.htm').write_bytes(src.replace(delim,js+b'\n'+delim))
def capture(job):
 path='/'+secrets.token_hex(12)
 box=[]
 class App(http.BaseHTTPRequestHandler):
  def log_message(self,*a):pass
  def do_GET(self):
   page=self.path.split('?')[0]
   if page=='/job':
    self.send_response(200);self.end_headers();self.wfile.write(json.dumps(job).encode());return
   if page==path:fn='world.htm'
   elif re.fullmatch('/(ore|slope|land|stone|mars|field)\\.jpg',page):fn=page[1:]
   else:return self.send_error(404)
   self.send_response(200);self.send_header('Content-Type','image/jpeg' if fn.endswith('jpg') else 'text/html;charset=utf-8');self.end_headers()
   with open('tmp/'+fn,'rb') as f:
    while buf:=f.read(65536):self.wfile.write(buf)
  def do_POST(self):
   if self.path!=path:return self.send_error(404)
   item=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
   if 'img' in item:
    base=root/('%03d'%item['i'])
    base.with_suffix('.jpg').write_bytes(base64.b64decode(item['img']))
    base.with_suffix('.json').write_text(json.dumps(item['row']))
    if item['i']%10==0:print(item['i'],round(time.monotonic()-t0,2),flush=True)
   else:box.append(item)
   self.send_response(204);self.end_headers()
 with http.HTTPServer(('127.0.0.1',0),App) as srv,tempfile.TemporaryDirectory(dir='tmp') as tmp:
  srv.timeout=.5
  os.environ['MALLOC_ARENA_MAX']='2'
  url='http://127.0.0.1:%s%s?capture&gl&w=1068&h=660'%(srv.server_port,path)
  if mode in ('exact','preview'):url=url.replace('1068&h=660','712&h=440')
  t0=time.monotonic()
  browser=subprocess.Popen([os.environ.get('BROWSER','chromium'),'--headless','--enable-logging=stderr',*(['--no-sandbox'] if os.getenv('ISOLATED_CHROMIUM')=='1' else []),'--disable-gpu-rasterization','--single-process','--in-process-gpu','--disable-gpu-shader-disk-cache','--disable-dev-shm-usage','--disable-crash-reporter','--no-zygote','--disable-background-networking','--disable-extensions','--use-angle=swiftshader','--enable-unsafe-swiftshader','--js-flags=--optimize-for-size --max-old-space-size=260 --expose-gc','--disable-accelerated-2d-canvas','--force-color-profile=srgb','--user-data-dir='+str(P(tmp).resolve()),url],stderr=open('chrome.log','a'))
  try:
   while not box and time.monotonic()-t0<150 and browser.poll() is None:srv.handle_request()
  finally:
   browser.terminate()
   try:browser.wait(2)
   except:browser.kill()
 if not box:print('exit',browser.returncode,round(time.monotonic()-t0,2),flush=True);return False
 r=box[0]
 if 'error'in r:raise RuntimeError(r)

 print('ok',mode,N,len(job),round(time.monotonic()-t0,2),flush=True)
 return True
if __name__=='__main__':
 import fcntl; handle=open("tmp/render.lock","w");fcntl.flock(handle,fcntl.LOCK_EX)
 prepare();gc.collect();__import__('ctypes').CDLL('libc.so.6').malloc_trim(0)
 points={'mid':list(range(76)),'preview':[0,16,19,22,26,35,50,72],'seq':list(range(76)),'exact':list(range(3,13))}
 for attempt in range(int(os.getenv('ATTEMPTS','3'))):
  job=[(i,3.5+i/14 if mode=='exact' else 3.44+i/30) for i in points[mode] if not (root/('%03d.json'%i)).exists()]
  if not job or capture(job):break
  time.sleep(1)
 else:raise RuntimeError('no capture')
