import os,sys,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
game,folder=map(Path,sys.argv[1:3])
folder.mkdir(exist_ok=True,parents=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':816,'height':484})
 p.context.set_offline(True)
 p.on('pageerror',lambda e:print(str(e)[:350],e.stack[:320],flush=True))
 p.on('console',lambda e:print(e.text[:850],flush=True) if e.type=='error' else None)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb)")
 p.goto(game.resolve().as_uri(),timeout=120000)
 p.wait_for_function('!!window.crossing',timeout=130000)
 p.evaluate("crossing.yard?.exit()")
 if p.locator("#coast8").count():p.locator("#coast8").click()
 for n in ['title_0','Meadow97_0','Meadow159_1','Meadow235_2','Water0_0']:
  n,mode=n.split("_");key=n.rstrip('0123456789')
  p.evaluate("m=>crossing.setLook(m)",int(mode))
  result=p.evaluate('''([name,t])=>{if(name!=='title'){crossing.watch(name);while(crossing.cursor<t&&!crossing.state.lit)crossing.step();}crossing.paint(300);return document.getElementById("view").toDataURL("image/jpeg",.94).split(',')[1]}''',[key,int(n[len(key):] or 0)])
  (folder/(n+mode+'.jpg')).write_bytes(base64.b64decode(result))
  print(n,flush=True)
 b.close()
