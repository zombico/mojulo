from playwright.sync_api import sync_playwright
from pathlib import Path
import os, tempfile
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':960,'height':726});c.set_offline(True)
 t=c.new_page();errors=[]
 t.on('pageerror',lambda e:(errors.append(str(e)),print(e,flush=True)))
 t.add_init_script("""let at=performance.now(),draw; window.requestAnimationFrame=f=>{draw=f;return 1}
 window.step=n=>{at+=40;draw(at)}
 Object.defineProperty(performance,'now',{value:()=>at})""")
 path=Path(tmp,'browser.html')
 path.write_text(Path('HC16.html').read_text().replace('\nplay();','\nwindow.testGame=play();').replace('return {snapshot,reopen,pcInput','return {aim:i=>anchors[i],snapshot,reopen,pcInput'))
 t.goto(path.as_uri())
 def click(s):t.evaluate('s=>document.getElementById("hc3"+s).click()',s)
 def show(s):
  t.evaluate('step()')
  t.screenshot(path=s+'.jpg',quality=93)
  assert t.evaluate("document.querySelector('#hc3scene').getContext('webgl').getError()===0")
  print(s,t.locator('#hc3advice').text_content(),t.locator('#hc3res').text_content(),flush=True)
 def lot(i):
  x,y=t.evaluate('''i=>{let {u,v}=testGame.aim(i),b=document.querySelector('#hc3view').getBoundingClientRect();return [b.x+u,b.y+v]}''',i)
  t.mouse.click(x,y)
 click('plan');show('empty')
 lot(10);t.keyboard.press('2');lot(9);show('custom')
 assert t.locator('#hc3res').text_content()=='4 / 8'
 t.keyboard.press('z');t.keyboard.press('z')
 click('example');show('starter');t.keyboard.press('3');lot(27);show('ward')
 click('rotate');show('side')
 click('visit')
 t.evaluate("for(let i=0;i<620;i++)testGame.tick(.02)")
 show('street')
 assert t.evaluate("testGame.state().foot.z < -18")
 assert not errors
 b.close()
