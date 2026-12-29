from snap import *
with sync_playwright() as a:
 b=launch(a);p=load(b,1680,945);p.set_default_timeout(120000)
 def capture(name,js,n):
  p.evaluate('()=>{window.gc?.();time=0;'+js+'}')
  for j in range(n-1):p.evaluate('draw()')
  snap(p,name,'')
  assert p.evaluate('gl.getError()===0')
 capture('Aphelion','',6)
 p.set_viewport_size(dict(width=1140,height=641))
 capture('before','layer=0;build(4);resize()',1)
 capture('relit','layer=1;build(4)',3)
 capture('night','layer=2;mode=2;build(4)',4)
 capture('desk','px=7.33;py=4.41;yaw=.751;pitch=-.11;mode=1;dirty=true',4)
 b.close()
