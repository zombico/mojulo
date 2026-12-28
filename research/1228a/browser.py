"""Build two offline pages, test real views, reopen two generations in fresh browsers.
Requires Python Playwright and a WebGL2 Chromium. CHROMIUM may name an executable.
"""
from build import page
from playwright.sync_api import sync_playwright
from pathlib import Path
from contextlib import contextmanager
from tempfile import TemporaryDirectory
import os,json,hashlib,sys
from itertools import zip_longest

def trace(actual,expected,label):
    for n,(a,e) in enumerate(zip_longest(actual,expected)):
        if a!=e:raise AssertionError(f'{label} first divergent event {n}, expected {e}, observed {a}')

@contextmanager
def opened(pw,f,suffix='',size=(934,700)):
    gpu=suffix!='#map'
    flags=['--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--mute-audio',
           '--disable-extensions','--disable-background-networking',
           '--enable-unsafe-swiftshader' if gpu else '--disable-gpu']
    if os.environ.get('SERIAL_BROWSER'):flags+=['--no-zygote','--single-process']
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=flags)
    try:
        q=b.new_page(offline=True,accept_downloads=True,viewport=dict(width=size[0],height=size[1]))
        errors=[]
        q.on('pageerror',lambda e:errors.append(str(e)[:250]))
        q.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
        q.set_default_timeout(45000)
        q.goto(f.as_uri()+suffix)
        q.wait_for_function('!!window.study')
        assert not q.evaluate('study.playing()')
        yield q
        assert not errors,errors[:3]
    finally:b.close()

def snap(q):return q.evaluate('MojuloVisit.snapshot()')
def save(q,f):
    with q.expect_download() as d:q.locator('#handoff').click()
    d.value.save_as(f)
    assert not q.evaluate('study.playing()')
    return snap(q)
def views(pw,src):
    with opened(pw,src) as q:
        s=snap(q)
        assert s['clock']==90
        assert not q.evaluate('study.ui.stats().unavailable')
        checks=q.evaluate("""()=>{
          const eq=x=>JSON.stringify(x)===JSON.stringify(study.capture()),ref=study.capture()
          const screen=document.querySelector('#screen')
          const frame=()=>screen.toDataURL()
          const select=x=>study.ui.select(x)
          const assert=(c,m)=>{if(!c)throw Error(m)}
          const raw=frame()
          select('dual');const first=frame()
          study.ui.reverse(true);study.render()
          assert(first===frame()&&eq(ref),'reversed view changed pixels or simulation')
          select('follow');select('reed');document.querySelector('#near').click()
          select('flint');document.querySelector('#near').click()
          document.querySelector('#director').click()
          assert(study.ui.stats().directed&&eq(ref),'portrait or treatment altered the visit')
          document.querySelector('#clear').click()
          assert(raw===frame()&&eq(ref),'cache reset changed the street')
          return study.ui.stats()
        }""")
        rows={}
        for key in ['late','inn','dual','reverse']:
            row=q.evaluate("""([key,ref])=>{
              study.restore(ref)
              if(key!=='late'){
                study.ui.reverse(key==='reverse')
                study.ui.select(key==='inn'?'inn':'dual')
              }
              let t=90
              const snapshots=[]
              for(const tick of [156,171,222,258,398]){
                study.advance(tick-t);t=tick
                if(key!=='late')study.render()
                snapshots.push(study.capture())
              }
              if(key==='late')study.ui.select('inn')
              return snapshots
            }""",[key,s])
            rows[key]=row
            for a,e in zip(row,rows['late']):
                trace(a['state']['patrol']['events'],e['state']['patrol']['events'],key)
                assert a==e,(key,a['clock'])
        assert rows['late'][-1]['state']['patrol']['events'][-2]['type']=='Rejoined'
        print('PASS views',src.stem,checks['draws'],'initial draws, four orders matched through 398',flush=True)
        q.set_viewport_size(dict(width=390,height=832))
        q.evaluate("study.ui.select('map')")
        assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
        q.click('#healthy');q.wait_for_function('study.read().tick>3');q.click('#play')
        assert not q.evaluate('study.playing()')
        q.click('#lights button:nth-child(3)')
        assert q.evaluate('!study.read().lamps[2]')
        q.click('#step');q.click('#skip')
        print('PASS live controls and mobile width',src.stem,flush=True)
def chain(pw,src):
    one=src.with_name(src.stem+'-1.html')
    two=src.with_name(src.stem+'-2.html')
    with opened(pw,src,'#map') as q:
        assert q.evaluate('MojuloVisit.generation')==0
        saved=save(q,one)
        ref=q.evaluate("""()=>{
          study.advance(150);study.act('delay',1.2);study.advance(30)
          study.act(1,false);study.advance(720);return study.capture()
        }""")
    with opened(pw,one,'#map') as q:
        assert snap(q)==saved and q.evaluate('MojuloVisit.generation')==1
        assert q.evaluate("study.read().mode==='Approaching'")
        q.evaluate('study.advance(150);study.render()')
        q.select_option('#rule','1.2')
        assert q.evaluate('study.read().mode')=='Checking'
        saved=save(q,two)
        assert saved['state']['patrol']['checkDelay']==.6 and saved['rules']['verification']==1.2
    with opened(pw,two,'#map') as q:
        assert snap(q)==saved and q.evaluate('MojuloVisit.generation')==2
        q.evaluate('study.advance(30);study.render()')
        q.click('#lights button:nth-child(2)')
        assert q.evaluate("!study.read().sees.includes('Bridge')")
        q.evaluate('study.advance(720);study.render()')
        trace(q.evaluate("study.read().events.filter(e=>e[1]==='Verified')"),[[258,'Verified'],[990,'Verified']],src.stem)
        assert snap(q)==ref
        print('PASS two offline downloads, checks 258 and 990',src.stem,flush=True)
if __name__=='__main__':
    with TemporaryDirectory() as temp,sync_playwright() as pw:
        for name in sys.argv[1:] or ['Slate','Cedar']:
            src=Path(temp)/(name+'.html')
            src.write_text(page(name))
            if not os.environ.get('ONLY_CHAIN'):views(pw,src)
            if not os.environ.get('ONLY_VIEWS'):chain(pw,src)
