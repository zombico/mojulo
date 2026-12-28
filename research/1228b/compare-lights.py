"""Compare two fresh Survey builds offline. Use the same Chromium for both."""
import base64, hashlib, os, sys
from pathlib import Path
from tempfile import TemporaryDirectory
from see import openScene, sync_playwright
from PIL import Image
from io import BytesIO

# The real director and pilot, with the clock advanced explicitly. This code
# goes into a temporary capture file and never into the distributed game.
capture = """
if(capture){
 let prev=-1
 window.pov=function([stop,sec,cab,preset]){
  if(prev<0||stop<prev||stop===prev&&sec<run.age){run=mission.newRun();mode='play'}
  prev=stop
  for(let i=0;i<7200&&cab!=="f"&&mode==='play';i++){
   const s=run,a=s.phase
   if(a>stop||a===stop&&s.age>=sec)break
   let x=0,z=-1,fire=false,boost=false
   if(a===0&&s.p.z<174||a===3&&s.p.z< -94)z=0
   if(a===2||a===4){
     fire=true;z=0;x=Math.sin(s.age*1.2)*.9
     if(a===4&&s.cycle>2.27&&s.cycle<3.14){boost=true;x=s.warning?.x>0?-1:1}
   }
   if(a===5)boost=s.age>1
   update(1/60,{x,z,fire,boost})
  }
  daylight.select(preset);inCab=cab==="c";if(cab==="f"){const {shot}=direct(sec);present(shot);ctx.resetTransform();ctx.clearRect(0,0,hud.width,hud.height)}else live()
  const out=document.createElement('canvas');out.width=W;out.height=H
  const c=out.getContext('2d')
  c.drawImage(canvas,0,0);c.drawImage(hud,0,0)
  return [run.phase,run.age,run.time,run.hp,out.toDataURL('image/png').split(',')[1]]
 }
}
"""
shots=[('f',0,3),('f',0,21),('f',0,48),('t',0,1),('t',1,1.5),('c',4,3.78)]
def render(source):
    s=Path(source).read_text()
    slot="}catch(e){document.querySelector('#loading')"
    if s.count(slot)!=1: raise ValueError('Expected a fresh Survey build')
    page=Path(tmp)/'test.html'
    page.write_text(s.replace(slot,capture+'\n'+slot))
    os.environ['FILM']=str(page)
    b,p=openScene(pw,800,450,head='capture&gl')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:320]))
    p.on('console',lambda m:errors.append(m.text[:320]) if m.type=='error' else None)
    try:
        for light in range(4):
            for view,phase,time in shots:
                result=p.evaluate("q=>pov(q)",[phase,time,view,light])
                assert not errors,errors
                frame=Image.open(BytesIO(base64.b64decode(result.pop())))
                assert frame.size==(800,450)
                pixels=frame.convert('RGBA').tobytes()
                assert len(set(pixels))>120
                yield light,view,phase,time,result,hashlib.sha256(pixels).hexdigest()
    finally:
        b.close()

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    before=list(render(sys.argv[1]))
    after=list(render(sys.argv[2]))
    for old,new in zip(before,after):
        assert old==new,(old,new)
    assert len(set(item[-1] for item in before))==len(before)==len(after)==24
    print('PASS 24 distinct 800 x 450 frames and pilot states matched')
