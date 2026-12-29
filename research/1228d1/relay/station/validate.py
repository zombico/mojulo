from snap import *
import json
with sync_playwright() as a:
 b=launch(a);p=load(b,502,291)
 p.set_default_timeout(120000)
 p.on('console',lambda e: print('WebGL',e.text[:150]) if 'ERROR' in e.text else None)
 test=p.evaluate("""()=>{
 let mesh=()=>{let out=new Uint8Array(total*52);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.getBufferSubData(gl.ARRAY_BUFFER,0,out);return out}
 let G=total/3
 changeLayer(0);let original=mesh();changeLayer(1);let B=mesh()
 let identical=original.length==B.length&&B.every((v,i)=>v===original[i])
 changeLayer(2)
 return {original:original.length/156,relit:B.length/156,identical,sanded:G,fullAtStart:visible()[1]/3,rooms:spans.slice(1).map((x,i)=>(x-spans[i])/3)}
 }""")
 print(test,flush=True);assert test['identical']
 p.keyboard.press('b');assert p.evaluate('layer===0')
 p.keyboard.press('r');assert p.evaluate('layer===1')
 p.keyboard.press('b');assert p.evaluate('layer===0');p.keyboard.press('b');assert p.evaluate('layer===2')
 for i in [1,2,0]:
  p.keyboard.press('l')
  assert p.evaluate('mode')==i
 p.evaluate('stillLimit=1')
 for pose in [[6,1.75,0,.137],[7.4,4,.66,-.07],[15,10,1.57,.01],[23.6,10,-1.57,0],[37,10,3.13,0],[35,22,-1.57,0],[19.5,22,.3,.12]]:
  err=p.evaluate("""v=>{
   [px,py,yaw,pitch]=v
   let snap=()=>{draw();let a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return a}
   prune=true;let a=snap();prune=false;let b=snap();prune=true
   let count=0,largest=0
   for(let i=0;i<a.length;i++){let d=abs(a[i]-b[i]);if(d)count++;largest=max(largest,d)}
   return [visible()[1]/3,count,largest,gl.getError()]
  }""",pose)
  print(pose,err,flush=True)
  assert err[3]==0
 b.close()
