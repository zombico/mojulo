from pathlib import Path
import json,sys,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1280,'height':720})
 p.on('pageerror',lambda e:print('ERROR',str(e)[:300],flush=True))
 p.on('console',lambda m:print(m.text[:500],flush=True) if m.type=='error' else None)
 p.add_init_script('window.requestAnimationFrame=f=>window.once=f')
 p.goto(Path(sys.argv[1]).resolve().as_uri()+'#'+sys.argv[2])
 p.wait_for_timeout(400)
 data=p.evaluate('''async()=>{const T=await import('three'),{pipeline}=await import('gpu'),{planner}=await import('probe'),{adaptiveGas}=await import('adaptive')
 const {renderer:r,scene,world,cam}=study,pipe=pipeline(T,r,adaptiveGas),plan=planner(T,r,scene)
 const gl=r.getContext(),pixel=new Uint8Array(4),w=1280,h=720,raw=new Uint8Array(4*w*h),rows=[]
 cam.aspect=16/9;cam.updateProjectionMatrix();r.setSize(w,h,false)
 for(let j=-1;j<3;j++){
  const row={},frames={}
  study.jump(j===1?3:j===2?5:0);cam.position.z-=.13;cam.updateMatrixWorld();world.update(2,0,cam,1)
  for(const name of (j===1?['cull','normal']:['normal','cull'])){
   pipe.resize(w,h)
   let t=performance.now()
   const metrics=pipe.draw(scene,cam,true,1,plan,name)
   const submit=performance.now()-t
   gl.readPixels(10,10,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   row[name]={...metrics,submit,ms:performance.now()-t}
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,raw)
   if(gl.isContextLost()||gl.getError())throw Error("readback failed")
   frames[name]=raw.slice()
  }
  row.changed=0
  for(let i=0;i<raw.length;i+=4)if([0,1,2].some(k=>frames.normal[i+k]!==frames.cull[i+k]))row.changed++
  if(j>=0)rows.push(row)
 }
 return rows}''')
 print(data);Path(sys.argv[2]+'-720.json').write_text(json.dumps(data,indent=2))
