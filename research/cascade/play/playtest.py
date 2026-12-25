from audit import *
import os
from playwright.sync_api import sync_playwright
roles=['base','a','b','c','a2','b2','c2']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1320,'height':880},reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
 page.goto(Path('Violet-Channel-4.0.html').resolve().as_uri())
 page.set_default_timeout(2600)
 def click(v):page.locator(v).click()
 def island(x):click('[data-id="'+x+'"]')
 import json
 for ed,n in [(9,8),(10,8)]:
  page.select_option('select',str(ed))
  click('[data-t="3"]')
  island('sand');island('slip')
  for i in range(n):
   page.locator('#options button').nth(i).click()
   page.wait_for_function("()=>document.querySelector('#reply').innerText.length>0")
   msg=page.locator('#reply').inner_text()
   if i<3:assert ('Undo 1' in msg)==(ed==9),msg
  click('#undo');click('#undo')
 page.select_option('select','9')
 page.screenshot(path='desktop.png',full_page=True)
 def play(seq):
  for v in seq[1:]: click('[data-go="'+v+'"]')
  assert page.locator('#headline').inner_text()=='The channel glows violet'
 def again():click('#veil button.primary')
 click('[data-t="3"]');island('rose')
 assert page.locator('#moves').inner_text()=='7'
 island('sand');assert page.locator('#moves').inner_text()=='6'
 page.select_option('select','0');assert page.locator('#moves').inner_text()=='8'
 page.select_option('select','9');assert page.locator('#moves').inner_text()=='6'
 click('#undo')
 for i in range(3):island('ash');island('slip')
 island('ash')
 assert page.locator('#headline').inner_text()=='The tide caught you'
 again()
 for j,r in enumerate(['old1','old2']+roles+['../start','../start']):
  s=load(r)
  for t in [0,2,3]:
   w,_=paths(s,t)
   if j==9 and t==3:w={p for p in w if len(p)<=8}
   found=page.evaluate("""([i,t])=>{changeEdition(i);changeTide(t);restart();let wins=[];function visit(h){if(h.at(-1)==='light'&&h.includes('rose')&&h.includes('cobalt')){wins.push(h);return}if(h.length<=limit())for(const p of exits(h.at(-1)))visit([...h,p])}visit(['slip']);return wins}""",[j,t])
   assert {tuple(x) for x in found}==w
   assert page.locator('#story').inner_text()==s['story']
   if j>=9:
    tour=max(w,key=lambda x:len(set(x)))
    fast=min(w,key=len)
    play(fast);assert 'Race won' in page.locator('#result').inner_text();again()
    play(tour);assert 'tour complete' in page.locator('#result').inner_text();again()
    assert page.locator('.earned').count()==2
    print(t,len(w),len(fast)-1,len(set(tour)),sum(len(set(x))==len(set(tour)) for x in w))
   elif j in range(2,9):
    play(min(w,key=len));again()
 page.set_viewport_size({'width':390,'height':844})
 page.select_option('select','9');click('[data-name=beacon]')
 page.wait_for_function("()=>document.querySelector('#reply').innerText.includes('2 winning routes')")
 assert page.evaluate('document.documentElement.scrollWidth<=390')
 page.screenshot(path='phone.png',full_page=True)
 for v in ['sand','cobalt','prism','rose','mirror','light']:island(v)
 assert page.locator('#headline').inner_text()=='The channel glows violet'
 assert not errors,errors
 print('PASS 33 route sets, 21 inherited and edited wins, twelve challenge awards, mobile storm win, blocked move, undo, loss, restart, edition switch')
