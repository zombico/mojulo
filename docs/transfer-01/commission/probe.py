from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
name,close,wide=sys.argv[1:]
file=next(Path(name).glob('*.html'))
out=Path('captures')/name
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1280,'height':840},offline=True,reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto(file.resolve().as_uri())
 s=p.locator('input[type=range]').first
 print(name, s.input_value(), p.locator('button').all_text_contents(),flush=True)
 def snap(key):
  p.wait_for_timeout(650)
  p.screenshot(path=out/(key+'.png'))
 snap('start')
 for i in (0,25,50,75,100):
  val=s.evaluate("""(s,i)=>{let a=Number(s.min||0), b=Number(s.max||100);s.value=a+(b-a)*i/100; for(const k of ['input','change']) s.dispatchEvent(new Event(k,{bubbles:true})); return s.value}""",i)
  snap('wide'+str(i))
  p.locator(close).first.click(timeout=3000)
  snap('close'+str(i))
  assert s.input_value()==val
  p.locator(wide).first.click(timeout=3000)
  assert s.input_value()==val
 snap('repeat')
 print('errors',errors)
 assert not errors
 b.close()
