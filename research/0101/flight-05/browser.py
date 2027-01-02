from playwright.sync_api import sync_playwright, Error
from pathlib import Path
import sys
o=Path(sys.argv[1])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=sys.argv[2],args=['--no-sandbox','--single-process','--no-zygote','--disable-gpu-shader-disk-cache','--disable-extensions','--disable-background-networking','--disable-breakpad','--js-flags=--max-old-space-size=192','--num-raster-threads=2','--renderer-process-limit=2','--disable-gpu-watchdog','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(device_scale_factor=.25 if '--skip-photos' in sys.argv else 1,viewport={'width':1230,'height':854})
 p.set_default_timeout(120000)
 errors=[]
 p.on("pageerror",lambda e:(errors.append(str(e)), print(str(e)[:200])))
 p.on('console',lambda m:print(m.type,m.text[:450]) if m.type=='error' else None)
 # Run the complete DOM and controls but keep SwiftShader idle during numerical checks.
 if '--scores' in sys.argv:
  p.add_init_script("""const animate=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=cb=>animate(cb.name==='loop'?()=>{}:cb)""")
 p.goto((o/'Flight-05.html').as_uri())
 p.wait_for_function('window.review && document.querySelector("#time").textContent')
 def paint():
  p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
 def shot(name):
  paint()
  p.screenshot(path=str(o/(name+'.png')),full_page=True,timeout=25000)
  print('photo',name)
 def act(js):
  return p.evaluate("""()=>{const $=id=>document.getElementById(id),pick=(id,n)=>{const el=$(id);el.selectedIndex=n;el.dispatchEvent(new Event('change'))},click=id=>$(id).click();"""+js+"}")
 if '--photos' in sys.argv:
  shot('chase')
  act("click('view');review.seek(204)")
  shot('pass')
  act("click('view');review.seek(246)")
  shot('turn')
  act("click('view');review.seek(182)")
  shot('scope')
  act("click('view');review.seek(195)")
  shot('squad')
  act("$('names').children[2].click();review.seek(180)")
  shot('vale')
  act("click('view');$('seats').children[1].click();review.seek(180)")
  shot('wing')
 if '--drafts' in sys.argv:
  for i,n in enumerate(['lark','flint','vale']):
   (o/n).mkdir(exist_ok=True)
   act(f"""$('names').children[{i}].click();if($('version').textContent==='Revised')click('version');
    for(let j=0;j<4&&!$('view').textContent.includes('Cockpit');j++)click('view');review.seek(165)""")
   shot(n+'/cockpit')
   act("click('view');click('view');click('view');click('view')")
   shot(n+'/overhead')
 if '--scores' in sys.argv:
  import csv
  with open(o/'results.csv') as f: rows=list(csv.DictReader(f))
  with open(o/'controls.csv') as f: rows+=list(csv.DictReader(f))
  for entry in range(6):
   for stage in ['first','final']:
    got=act("""click('start');pick('entry',"""+str(entry)+""");
     if(($('version').textContent==='First draft')!=="""+str(stage=='first').lower()+""")click('version')
     const scores=[]
     for(let op=0;op<3;op++){
      pick('red',op)
      for(let s=0;s<2;s++){
       pick('spacing',s)
       for(let i=0;i<3;i++){
        $('names').children[i].click()
        click('end')
        const g=review.sim.grade()
        if(g.end!==review.reference.end)throw Error('reference mismatch')
        scores.push([g.end,g.seconds,g.blue,g.red,g.shots,g.hits,g.hull,g.wingKills,g.assists,g.shared])
        click('start')
       }
      }
     }
     return scores""")
    expected=[[x['end']]+[float(x[k]) for k in ['seconds','blue','red','shots','hits','hull','wingKills','assists','shared']]
      for x in rows if x['entry']==str(entry) and x['stage']==stage and x['wings']=='team']
    assert got==expected,[(i,g,e) for i,(g,e) in enumerate(zip(got,expected)) if g!=e][:2]
    print(entry,stage,len(got),'matched')
 if '--live' in sys.argv:
  act("click('start');$('seats').children[1].click();click('take')")
  p.keyboard.down('a')
  p.keyboard.down('f')
  p.wait_for_function("review.sim.tape.some(e=>e.pads[1][1]<0&&e.pads[1][5])")
  p.keyboard.up('a')
  p.keyboard.up('f')
  for key in ['t','g','p']:p.keyboard.press(key)
  assert act("return review.live&&review.sim.tracks[1].shots>0")
  act("click('take');click('start');pick('wings',3);click('end')")
  assert act("return !review.live&&review.sim.grade().wingKills===0&&review.sim.grade().blue<=1")
  p.set_viewport_size({'width':390,'height':844})
  paint()
  assert p.evaluate("document.body.scrollWidth<=390")
  print('live takeover, shooting, solo and narrow layout passed')
 assert not errors,errors
 b.close()
