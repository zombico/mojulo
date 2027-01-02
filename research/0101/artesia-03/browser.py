from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--disable-background-networking','--disable-breakpad','--num-raster-threads=1','--renderer-process-limit=1','--disable-gpu-watchdog','--no-sandbox','--single-process','--no-zygote','--disable-gpu-shader-disk-cache','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--js-flags=--max-old-space-size=240'])
 p=b.new_page(viewport={'width':1250,'height':850},device_scale_factor=.48)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m: errors.append(m.text[:300]) if m.type=='error' else None)
 p.add_init_script("""const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{
 if(cb.name==='loop'){window.live=cb;return 0}return raf(cb)}""")
 p.context.set_offline(True)
 p.goto(Path('Artesia-03.html').resolve().as_uri(),timeout=60000)
 p.wait_for_function('!!window.review',timeout=60000)
 p.set_default_timeout(60000)
 def shot(n):
  if '--capture' in sys.argv:p.screenshot(path=n+'.jpg',quality=90)
  print(n,flush=True)
 def ev(code):
  return p.evaluate('()=>{'+code+'}')
 shot('title')
 ev("document.querySelector('#cast').click()")
 assert ev('return review.paused')
 frame=ev("return review.state.frame")
 for actor in ['folk','ramba','captain','escort','hero']:
  p.evaluate("id=>document.querySelector('[data-person='+id+']').click()",actor)
  ev("review.paint()")
  shot(actor)
 for costume in ['parade','tide','guard']:
  p.select_option('#costume',costume)
  p.wait_for_function("!document.querySelector('#costume').disabled")
  ev("review.paint()")
  assert ev('return review.costume')==costume
  shot(costume)
 assert ev("return review.state.frame")==frame
 ev("document.querySelector('#exit').click();review.paint()")
 assert not ev("return review.paused")
 for t,title in [(90,'run'),(163,'quay'),(525,'fight'),(903,'rescue')]:
  p.evaluate('t=>{review.reset("reed",true);for(let i=0;i<t;i++)review.advance();review.paint()}',t)
  shot(title)
 ev('review.reset("reed")')
 ev("document.getElementById('book').click()")
 assert ev("return document.querySelector('#journal').open && !document.querySelector('#lamp').style.display")
 shot('chapter')
 ev("document.querySelector('#close').click()")
 p.wait_for_function('!review.paused')
 ev("document.querySelector('#test').click()")
 assert ev("return review.state.story.see().ward && review.state.foes.find(e=>e.id==='G1').wind===18")
 shot('sentry')
 p.keyboard.down('k')
 ev("for(let j=0;j<18;j++) review.advance(); review.paint()")
 p.keyboard.up('k')
 assert ev("return review.state.blocks===1")
 shot('blocked')
 ev("document.querySelector('#book').click()")
 assert ev("return document.querySelector('#journal').open && !document.querySelector('#fairy').style.display")
 shot('book-joined')
 ev("document.querySelector('#close').click()")
 p.wait_for_function('!review.paused')
 ev("document.querySelector('#path').value='alternative';document.querySelector('#test').click()")
 hp=ev("return review.state.hero.hp")
 p.keyboard.down('k')
 ev("for(let j=0;j<18;j++)review.advance()")
 p.keyboard.up('k')
 assert ev("return review.state.hero.hp")==hp-2
 import json
 data=json.loads(Path('results.json').read_text())
 for r in sorted(data,key=lambda r:r['name']):
  result=p.evaluate("""([name,path,rule])=>{
  document.querySelector('#path').value=path;document.querySelector('#rule').value=rule
  review.reset(name,true)
  const s=review.state
  for(let j=0;j<2800&&!s.done&&!s.lost;j++)review.advance()
  return [s.done,s.hero.hp,s.events]}""",[r['name'],r['key'],r['rule']])
  assert result==[True,r['hp'],r['events']],r
  print(r['name'],r['key'],r['rule'],flush=True)
 ev("""document.querySelector('#rule').value='ruins';document.querySelector('#path').value='walk';review.reset('gull',true)
 for(let j=0;j<140;j++)review.advance();review.paint()""")
 shot('carys')
 # Inspecting a captured companion or changing dress must not advance the story.
 snapshot="return [review.state.frame,review.state.hero.hp,review.state.events,review.state.story.see().ward,review.watching]"
 before=ev(snapshot)
 ev("document.querySelector('#cast').click();document.querySelector('[data-person=ramba]').click();review.advance();review.paint()")
 assert ev("return review.paused") and ev(snapshot)==before
 ev("document.querySelector('#exit').click();review.paint()")
 assert not ev("return review.paused") and ev(snapshot)==before
 ev("document.querySelector('#take').click()")
 assert not ev("return review.watching")
 p.keyboard.press('e')
 ev("review.advance()")
 assert ev('return review.state.met')
 ev('review.reset("coral")')
 p.keyboard.down('w')
 ev("live(1);live(160)")
 p.keyboard.up('w')
 assert ev('return review.state.hero.p[1]<-.3')
 p.keyboard.press('p')
 assert ev('return review.paused')
 p.set_viewport_size({'width':390,'height':844})
 ev("review.paint()")
 assert ev("return document.documentElement.scrollWidth<=innerWidth")
 shot('mobile')
 # Change costumes while following the same run, then exercise drawn actions on the alternate rigs.
 p.set_viewport_size({'width':1050,'height':735})
 for outfit in ['tide','parade']:
  ev('review.reset("reed",true);for(let i=0;i<90;i++)review.advance();review.paint()')
  before=ev(snapshot)
  p.select_option('#costume',outfit)
  p.wait_for_function("!document.querySelector('#costume').disabled")
  ev('review.paint()')
  assert ev(snapshot)==before and ev('return review.costume')==outfit
  ev('for(let i=90;i<525;i++)review.advance();review.paint()')
  assert ev('return review.state.hero.cd>0') or ev('return review.state.blows>0')
  shot(outfit+'-combat')
 print(errors,flush=True)
 assert not errors
 b.close()
