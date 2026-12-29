from snap import *
Path('frames').mkdir(exist_ok=True)
with sync_playwright() as a:
 b=launch(a);p=load(b,768,432)
 p.evaluate('stillLimit=1')
 for i in range(144):
  if i%12==0:p.evaluate("window.gc?.()")
  js=f'time={i}/12;'
  if i<36:
   if i%12:continue
   js+=f'layer={i//12};build(4);'
  elif i<84:
   js+=f'{{let u=({i}-36)/48; px=6-1.39*sin(3.14159*u);py=1.75+5.1*u;yaw=atan2(6-px,15.48-py);pitch=.137-.055*u}}'
  elif i<114:
   js+=f'{{let u=({i}-84)/30;px=7.38-.5*u;py=3.94+u*.73;pitch=-.077+u*.078;yaw=.66-u*.34}}'
   if i==84:js+='mode=1;dirty=true;'
  else:
   js+=f'{{let u=({i}-114)/30;px=6.93-.9*u;py=10-3.7*u;yaw=atan2(6-px,15.48-py);pitch=.031+.067*u}}'
   if i==114:js+='mode=2;dirty=true;'
  name=f'frames/{i:03}'
  snap(p,name,js)
  if i<36:
   for j in range(1,12):Path(f'frames/{i+j:03}.jpg').write_bytes(Path(name+'.jpg').read_bytes())
  assert p.evaluate('gl.getError()===0')
 b.close()
