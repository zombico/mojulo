"""Independent operator check on immutable single-file pages. No authoring calls."""
from pathlib import Path
import sys,os,base64,io,json,hashlib,shutil
from PIL import Image
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
def sha(raw):return hashlib.sha256(raw).hexdigest()
def sample(browser,source,label):
    folder=root/'check'/label
    folder.mkdir(exist_ok=True,parents=True)
    page=folder/'world.html'
    shutil.copyfile(source,page)
    uri=page.as_uri()+'?t=500'
    errors=[];requests=[]
    ctx=browser.new_context(viewport={'width':1120,'height':780},offline=True,service_workers='block')
    p=ctx.new_page()
    p.set_default_timeout(180000)
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    p.on('request',lambda r:requests.append(r.url[:100]) if r.url!=uri and not r.url.startswith(('data:','blob:')) else None)
    p.on('websocket',lambda w:requests.append(w.url[:100]))
    # Align the flame clock identified in 19 for the matched-frame comparison.
    p.add_init_script('window.__mojClock=500')
    p.goto(uri,wait_until='load')
    p.locator('.hud button').first.wait_for()
    p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
    views=p.evaluate("""()=>{
      const c=document.querySelector('canvas')
      const spawn=[...document.querySelectorAll('.hud button')].find(b=>b.textContent==='spawn')
      c.dispatchEvent(new WheelEvent('wheel',{deltaY:200,bubbles:true,cancelable:true}))
      const far=c.toDataURL()
      spawn.click()
      return {spawn:c.toDataURL(),far}
    }""")
    result=dict(html=sha(page.read_bytes()),title=p.title(),views={},errors=errors,external=requests)
    for name,raw in views.items():
        png=base64.b64decode(raw.split(',')[1])
        (folder/(name+'.png')).write_bytes(png)
        im=Image.open(io.BytesIO(png)).convert('RGB')
        assert im.size==(1120,780) and len(im.getcolors(1<<24) or [])>100
        result['views'][name]=sha(im.tobytes())
    assert len(set(result['views'].values()))==2
    assert sha(source.read_bytes())==result['html'] and not errors and not requests
    result['browser']=browser.version
    (folder/'receipt.json').write_text(json.dumps(result,indent=2))
    print(label,result,flush=True)
    ctx.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage',
      '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    for arg in sys.argv[2:]:
        name,path=arg.split('=',1)
        sample(b,root/path,name)
    b.close()
