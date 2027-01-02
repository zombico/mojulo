from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,os,json
with sync_playwright() as pw, tempfile.TemporaryDirectory() as dest:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--single-process','--no-zygote','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 t=b.new_page(viewport={'width':980,'height':680},accept_downloads=True)
 t.context.set_offline(True)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)))
 t.add_init_script("""let time=0,draw;window.requestAnimationFrame=fn=>{draw=fn;return 1}
 window.frameOnce=()=>{time+=100;draw(time);if(document.querySelector('#view').getContext('webgl').getError())throw Error('GL error')}""")
 def frame():t.evaluate('frameOnce()')
 def click(id):t.locator('#'+id).click(timeout=5000)
 def rec():return t.evaluate("JSON.parse(localStorage.getItem('bellwater/district/1/save'))")
 def start():t.goto(Path('HC17-Bellwater.html').resolve().as_uri());frame()
 def tile(col,row):
  x,y=t.evaluate("""([c,r])=>{
    const v=document.querySelector('#view'),w=v.clientWidth,h=v.clientHeight
    const A=w<=670&&h>540?123:h>540?96:60,B=h<=540?70:w<=980?153:111
    const fit=Math.max(37.2*h/Math.max(60,h-A-B),50*h/w)
    const pos=12.25+(B-A)*fit/h
    return [w/2+(c-4)*10*h/(2*fit),h/2-((pos-(3-r)*10)*Math.sin(1.473)-125*Math.cos(1.473))*h/(2*fit)]
  }""",[col,row])
  assert t.evaluate("([x,y])=>document.elementFromPoint(x,y).id==='view'",[x,y]),(col,row,x,y)
  t.mouse.click(x,y)
 start();click('save')
 initial=rec();assert initial['jobs']=={} and len(initial['plan'])==63
 t.evaluate("localStorage.setItem('mojulo/hijack-city/hc15/slot','unchanged')")
 click('plan');frame();tile(3,0);click('save')
 assert rec()['plan'][3]=='h',rec()
 click('undo');click('save');assert rec()==initial
 click('redo');click('sun');click('save');after=rec()
 assert after['dusk'] and after['plan'][3]=='h'
 click('walk');t.keyboard.down('w');frame();t.keyboard.up('w');click('save')
 walked=rec();assert walked['person']['z']<30
 click('files')
 with t.expect_download() as download:click('download')
 path=Path(dest,'town.json');download.value.save_as(path)
 assert json.loads(path.read_text())==walked
 click('empty');frame()
 assert t.locator('#stats').inner_text().lower().startswith('1 street')
 click('files');click('load');click('save');assert walked==rec()
 print('Desktop offline WebGL. Edited D1, undid and redid, toggled dusk, walked, downloaded, cleared, reopened.')
 t.reload();frame();click('files');click('load');click('save');assert rec()==walked
 click('files');click('shuffle');click('save');assert rec()['seed']==2
 click('files');t.locator('#upload').set_input_files(path);t.wait_for_selector('#dialog',state='hidden')
 click('save');assert rec()==walked
 assert t.evaluate("localStorage.getItem('mojulo/hijack-city/hc15/slot')")=='unchanged'
 click('files');t.locator('#upload').set_input_files(Path('Bellwater-North-Pier.json'))
 t.wait_for_selector('#dialog',state='hidden');frame();click('save')
 assert rec()['destination']==54 and rec()['dusk']
 print('Reload, different seed, file import, mid-route sample and old slot isolation passed.')
 click('files');click('empty');click('plan')
 t.set_viewport_size({'width':390,'height':844});frame()
 click('tool0');tile(4,1);click('tool1');tile(3,1);click('save')
 assert rec()['plan'][13]=='r' and rec()['plan'][12]=='h'
 click('tool5');tile(4,1);click('save');assert rec()['plan'][13]=='r'
 assert t.evaluate("document.querySelector('#tools').getBoundingClientRect().width<=innerWidth")
 print('Phone viewport. Extended street and built chalet. Rejected the disconnected plan.')
 assert not errors,errors
 b.close()
