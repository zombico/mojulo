"""Use a second draw with a frozen clock as a reference, outside the frame budget."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 results={}
 for world in ['cedar','slate']:
  p=b.new_page(viewport={'width':768,'height':432})
  p.add_init_script('window.requestAnimationFrame=f=>window.one=f')
  p.goto(Path(sys.argv[1]).resolve().as_uri()+'#'+world)
  p.evaluate('document.body.classList.add("clean")')
  p.wait_for_timeout(400)
  module=Path('detail-review.mjs')
  if not module.exists():module=Path('../../world/render/detail-review.mjs')
  results[world]=p.evaluate("""()=>{
  """+module.read_text().replace('export function','function')+"""
  const gl=study.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const take=()=>{one(100);const out=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out);return out}
  const limited=take(),cols=Math.ceil(w/16),paid=metrics.paid/cols
  const start=Math.floor((Math.ceil(h/16)-paid)/2)*16,end=start+paid*16
  const full=take(),rgb=new Uint8Array(3*w*h+h),meritMap=new Uint8Array(w*h)
  let count=0,diff=0,largest=0,changed=0
  for(let k=0;k<w*h;k++){
    const y=Math.floor(k/w)
    for(let c=0;c<3;c++)rgb[k*3+y+1+c]=limited[4*k+c]
    if(y>=start&&y<end)continue
    meritMap[k]=3;count++
    const error=Math.max(...[0,1,2].map(i=>Math.abs(limited[4*k+i]-full[4*k+i])))
    if(error>4)changed++
    largest=Math.max(largest,error);diff+=error
  }
  const result=detailReview()({w,h,rgb,meritMap},{epoch:1,gas:256,sample:k=>65536*full[4*k]+256*full[4*k+1]+full[4*k+2]})
  return {w,h,paidRows:paid,count,changed,largest,meanPeakError:diff/count,checked:result.spent,patched:result.repairs.length}
  }""")
  print(results[world],flush=True);p.close()
 Path('review.json').write_text(json.dumps(results,indent=2))
