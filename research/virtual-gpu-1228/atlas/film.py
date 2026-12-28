import os
from pathlib import Path as P
from playwright.sync_api import sync_playwright
import base64,sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','chromium'),args=['--no-zygote','--single-process','--disable-dev-shm-usage','--no-sandbox','--disable-gpu','--disable-software-rasterizer','--js-flags=--max-old-space-size=160','--allow-file-access-from-files'])
 t=b.new_page();t.on('pageerror',lambda e:print(str(e)[:280],flush=True));t.on('console',lambda m:print(m.text[:420]) if m.type=='error' else None);t.goto(P('../Atlas-Descent-01.html').resolve().as_uri()+'?test');t.wait_for_function('!!window.ready',timeout=25000)
 t.evaluate("""()=>{
 window.reel=async n=>{
 let a=[]
 for(let i=n;i<n+30;i++){
 let q=i/30
 if(q<23)render(ease(q,.42,22.4))
 else {
 let index=Math.floor((q-23)/3)
 let w=[46,4.2,290][index],removed=(i-690)%90>=30&&(i-690)%90<70
 render(pAt(w)/pAt(.86),removed,true)
 tag(25,25,removed?'B    /    Maple felled':(i-690)%90<30?'A    /    Standing':'A    /    Restored','SAME CAMERA')
 }
 a.push(await new Promise(r=>v.toBlob(r,'image/jpeg',.936)))
 }
 let link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(a));link.download='f.mjpeg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),50)
 }
 }""")
 for n in range(0,960,30):
  f=P(f'part{n:04}.mjpg')
  if f.exists() and f.read_bytes().count(bytes([255,217]))==30:continue
  with t.expect_download(timeout=20000) as d:t.evaluate("i=>reel(i)",n)
  d.value.save_as(f);d.value.delete()
  print(n,flush=True)
