from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
import os
os.chdir('replay')
m='shared'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1672,'height':941});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('../Sky-S02C.html').resolve().as_uri()+'#'+m)
 data=p.evaluate('''()=>{
 let anchors=[],fail=[],result={},route=[],checks=[];
 for(let j=0;j<5;j++){view(j);anchors.push([cam,yaw,pitch,fly,!!candidate(cam)])}
 for(let i=-330;i<=1070;i++){
 let z=i/10;let h=foot(z),x=center(z);if(!candidate([x,0,z],false))fail.push(z);
 if(i%10===0)route.push([x,h[1],z,h[0]])
 }
 place(-33);
 for(let d of [1,-1]){
 guide(d);let error=0;
 for(let j=0;j<1400;j++){stroll(.1);error=max(error,abs(cam[2]-(d==1?-33:107)-d*(j+1)*.1))}
 result[d==1?'upstream':'downstream']={end:cam,maxError:error};
 }
 for(let z of [-30,-10,0,10,20,45,65,80,99]){
  place(z);move(12,0,0);let margin=foot(z)[0]-cam[0];
  place(z);move(-12,0,0);checks.push({z,margin,westStop:cam[0],wall:blocked([cam[0]-.13,cam[1]-.4,z],.35)||blocked([cam[0]-.13,cam[1]-1.3,z],.35)||blocked([cam[0]-.13,cam[1],z],.35)})
 }
 setFly(true);cam=[0,2,36.6];move(10,0,0);result.boulderStop=cam.slice();
 cam=[3,10,53];move(0,0,25);result.archCrossing=cam.slice();
 cam=[3,11,66];move(0,15,0);result.archStop=cam.slice();
 cam=[center(9),7,9];move(0,14,0);result.roofStop=cam.slice();
 view(0);draw();return {contract,stats,anchors,fail,result,checks,route,gl:gl.getError()}
}''')
 print({k:data[k] for k in ['anchors','fail','result','checks','gl']});print(errors)
 Path(m+'.json').write_text(json.dumps(data,indent=2))
 p.keyboard.press('h')
 for j in ([0,2] if m=='shared' else [0,2]):
  p.evaluate(f'view({j});draw()');p.screenshot(path=m+str(j)+'.png')
