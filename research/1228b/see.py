from playwright.sync_api import sync_playwright
import os,sys,base64,time,pathlib,json
def openScene(p,w=1000,h=484,fast=False,head='capture'):
 b=p.chromium.launch(executable_path=os.environ.get('BROWSER'),headless=True,args=['--disable-gpu-rasterization','--single-process','--in-process-gpu','--disable-gpu-shader-disk-cache','--disable-dev-shm-usage','--disable-crash-reporter','--no-zygote','--disable-background-networking','--disable-extensions','--use-angle=swiftshader','--enable-unsafe-swiftshader','--js-flags=--max-old-space-size=350 --expose-gc','--disable-accelerated-2d-canvas'])
 pg=b.new_page(viewport={'width':w,'height':h})
 pg.on('pageerror',lambda e: print('error',e,flush=True))
 pg.on('console',lambda e:print(e.type,e.text[:680],flush=True) if e.type in ('error','warning') else None)
 pg.goto(pathlib.Path(os.getenv('FILM','The-Survey.html')).resolve().as_uri()+'?'+head+'&w='+str(w)+'&h='+str(h)+('&fast' if fast else ''))
 pg.wait_for_function('window.ready===true',timeout=17000)
 pg.evaluate('()=>{if (window.gc)gc()}')
 return b,pg
def show(pg,item):
 return base64.b64decode(pg.evaluate('v=>window.show(v)',item))
