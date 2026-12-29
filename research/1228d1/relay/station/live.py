from snap import *
with sync_playwright() as a:
 b=launch(a)
 p=b.new_page(viewport={'width':640,'height':368})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('Aphelion.html').resolve().as_uri(),timeout=120000)
 p.wait_for_function('samples>=2',timeout=90000)
 print('Live loop',p.evaluate('[time,samples,gl.getError()]'),flush=True)
 p.evaluate('requestAnimationFrame=()=>{}')
 for w,h in [(360,795),(390,820),(660,372),(900,560),(1200,720)]:
  p.set_viewport_size(dict(width=w,height=h))
  bounds=p.evaluate("""()=>['looks','phases','help','watch','title'].map(s=>{let r=$(s).getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]})""")
  for i,(x,y,r,t) in enumerate(bounds):
   assert x>=0 and r<=w and y>=0 and t<=h,(w,i,bounds)
   for j,(a1,b1,c1,d1) in enumerate(bounds[:i]):
    assert c1<=x or a1>=r or b1>=t or d1<=y,(w,i,j,bounds)
 print('HUD validated at five sizes',flush=True)
 assert not errors,errors
 b.close()
