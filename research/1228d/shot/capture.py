import json,os,sys,importlib,hashlib
from pathlib import Path as P
here=P.cwd()
phase=sys.argv[1]
assert phase in ['start','return']


sys.argv=['full.py','4','run']
import full as r
r.root=P('first' if phase=='start' else 'last');r.root.mkdir(exist_ok=True)
r.prepare()
src=P('tmp/world.htm')
h=src.read_text()
def swap(a,b):
 global h
 assert h.count(a)==1,(a,h.count(a))
 h=h.replace(a,b)
swap('else renderer.render(world,cam)\n native?.resolve()', 'else void 0\n native?.resolve()')
swap('const r2=(()=>{','const gemCode='+json.dumps((here/'gem.glsl').read_text())+'\n'+(here/'rig.js').read_text()+'\nconst r2=(()=>{')
swap('varying vec3 A,N,P,C;\n varying float K;\n uniform sampler2D stone;', '${gemCode}\n varying vec3 A,N,P,C;\n varying float K;\n uniform sampler2D stone;')
swap('col+=vec3(1.,.49,.21)*hotspot.w*(.82+max(0.,n.y));','col+=inherit(vec3(1.,.49,.21)*hotspot.w*(.82+max(0.,n.y)),P,n,e,c,.7,1.,0.);')
swap('uniforms:{...shared,heat}', 'uniforms:{...shared,...gU,heat}')
winner=json.loads(P('light.json').read_text())['winner']
packet=P('entries/'+winner+'.json').read_text()
swap('function expose(t){','const chosen='+packet+';\nfunction expose(t){\n daylight.select(2)')
if phase=='return':
 track=json.loads(P('A5.json').read_text())['play']
 swap('function expose(t){','const driveTrack='+json.dumps(track)+';let rx;\nfunction expose(t){\n rx=driveTrack[Math.round((t-3.44)*30)];')
 swap('const delta=V(0,-.205*kick,drop-.11*brace-.15*kick)','const delta=V(0,-.205*kick,drop-.11*brace-.15*kick-(m===rhino?rx.heave/s:0))')
 swap('if(id===2)rig.deploy(drive)','if(id===2){if(rx){by.core.e.rotateY(rx.roll);by.core.e.rotateX(rx.pitch)}rig.deploy(drive)}')
h=h[:h.index(' for(const [i,t] of job){')]+''' for(const [k,t,ids] of job){
  expose(t)
  for(const a of ids){
   const i=k+100*a
   const row=lightDraw(chosen,t,a===1?0:1)
   row.t=t;row.k=k;row.a=a;row.body=rhino.by.core.e.getWorldPosition(V()).toArray()
   row.eye=rhino.by.head.e.getWorldPosition(V()).toArray()
   row.feet=['footL','footR'].map(f=>rhino.by[f].e.getWorldPosition(V()).toArray())
   row.screen=rhino.by.head.e.getWorldPosition(V()).project(cam).toArray()
   row.core=rhino.by.core.e.quaternion.toArray()
   const img=canvas.toDataURL('image/jpeg',.96).split(',')[1]
   await fetch(location.pathname,{method:'POST',body:JSON.stringify({i,row,img})})
  }
  if(k%6===0)window.gc?.()
 }
 '''+h[h.index('await fetch(location.pathname,{method:\'POST\',body:\'{"done":true}'):]
src.write_text(h)
for group in range(0,76,38):
 for retry in range(4):
  job=[]
  for k in range(group,group+38):
   if os.getenv('SPOT')=='1' and k!=22:continue
   ids=[a for a in ([1,2] if phase=='start' else [5]) if not (r.root/f'{100*a+k:03}.json').exists()]
   if ids:job.append((k,3.44+k/30,ids))
  if not job or r.capture(job):break
 else:raise Exception('capture failed')
