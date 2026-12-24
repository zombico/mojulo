from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1350,'height':780},device_scale_factor=1.5)
 p.goto(Path('Gravity-21.html').resolve().as_uri())
 p.evaluate("""()=>{
 document.body.innerHTML='<main style="max-width:none;padding:28px"><small>MOJULO &nbsp; / &nbsp; GRAVITY 21 × INDRA × ZAWARUDO</small><h1>When the landing becomes free</h1><p>Left to right &nbsp; · &nbsp; First proof and delivery. Each builder began with eight gas. Both released bookings made room for a dog.</p><div id="sheet" style="display:grid;grid-template-columns:1fr 1fr;gap:16px"></div></main>'
 for(const id of ['MN','KN']){
 const r=data.find(t=>t.k===id)
 for(const j of [0,1]){
 const d=document.createElement('div')
 d.innerHTML='<b>'+({'MN':['Loop expected · crew','Belt disconnected · dog'],'KN':['Hamper expected · clear deck','Hamper diverted · dog']})[id][j]+'</b><canvas width=1200 height=720></canvas>'+(j?'3 released &nbsp; / &nbsp; '+cost(r.b)+' edits &nbsp; / &nbsp; '+r.end+' free':'3 held &nbsp; / &nbsp; 4 edits &nbsp; / &nbsp; 1 free')
 el('sheet').append(d);draw(d.querySelector('canvas'),j?r.q:r.p)
 }}
 }""")
 p.locator('main').screenshot(path='Gravity-21-Plates.png')
