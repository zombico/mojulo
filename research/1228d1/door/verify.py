from snap import *
import json
with sync_playwright() as a:
 b=launch(a);p=load(b,320,180)
 print('browser',b.version,flush=True)
 q=p.evaluate("""()=>{
 const report=[]
 for(space=0;space<4;space++){
 bay()
 let A=new Float32Array(leaf*13),L=-9,R=9
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.getBufferSubData(gl.ARRAY_BUFFER,0,A)
 // Conservative triangle boxes against a straight, upright player swept through the door.
 for(let i=0;i<A.length;i+=39){
  const coords=k=>[A[i+k],A[i+k+13],A[i+k+26]]
  let x=coords(0),y=coords(1),z=coords(2)
  if(max(...z)<.04||min(...z)>1.85||min(...y)>2.5||max(...y)<-2.5)continue
  if(max(...x)<0)L=max(L,...x)
  else if(min(...x)>0)R=min(R,...x)
  else throw Error('Lane blocked by static triangle '+i/39)
 }
 let bounds=[],xMax=-100,yMax=-100,peak=0,union=null
 for(let i=0;i<=48;i++){
  rig(i/48);xMax=max(xMax,actor.high[0]);yMax=max(yMax,actor.high[1])
  union=merge(union,extent);bounds.push(extent)
 }
 let a=project(-1.101,.039,0),z=project(1.101,.039,2.666)
 peak=area(merge(rect(...a,...z),rect(...union)))
 const clearance=min(-L,R,-xMax)-.30
 if(clearance<=0||peak>limit)throw Error('Clearance or repair ceiling')
 report.push({space,L,R,xMax,yMax,clearance,peak})
 }
 space=0;bay();return report
 }""")
 print(q,flush=True)
 Path('clearance.json').write_text(json.dumps(q,indent=2))
 v=p.evaluate("""()=>{
 let run=()=>{if(pending)window.later(performance.now()+2000);if(gl.getError())throw Error('WebGL problem')}
 const click=id=>{$(id).click();run()}
 const verify=x=>{if(!x)throw Error('Control state')}
 click('toggle');verify(gate===0);click('lamp');verify(!on);click('step');verify(pose===1)
 click('lamp');verify(stats.reason==='Repair');click('reset');verify(gate===1&&pose===0&&on)
 $('open').value=23;$('open').dispatchEvent(new Event('input'));run();verify(gate===.23)
 $('cam').selectedIndex=2;$('cam').dispatchEvent(new Event('change'));run();verify(view===2&&stats.reason==='Retain')
 for(let i of [1,3,0,2]){$('methods').children[i].click();run();verify(method===i)}
 $('world').selectedIndex=2;$('world').dispatchEvent(new Event('change'));run();verify(space===2&&stats.reason==='Cold start')
 click('play');verify(!!moving);click('play');verify(!moving)
 click('hide');verify($('hud').hidden);click('restore');verify(!$('hud').hidden)
 click('help');verify($('info').open);click('back');verify(!$('info').open)
 return 'Control checks passed'
 }""")
 print(v,flush=True)
 b.close()
