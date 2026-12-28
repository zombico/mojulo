from pathlib import Path as P
import sys,os,importlib.util,json,shutil
here=P(__file__).resolve().parent
def read(name):return (here/name).read_text()
survey=P(sys.argv[1]).resolve()
os.environ['SURVEY']=str(survey)
edition,task=sys.argv[2:4]
output=sys.argv[4] if len(sys.argv)>4 else edition
os.chdir(here)
session=here/('temp-'+output);session.mkdir(exist_ok=True)
for file in ['r1.js','r2.js','r3.js','r4.js','shot.js']:shutil.copy(here.parent/file,session/file)
os.chdir(session)
sys.argv=['full.py','4','test']
spec=importlib.util.spec_from_file_location('spin',here.parent/'full.py')
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
r.root=here/'captures'/output;r.root.mkdir(exist_ok=True,parents=True)
r.prepare()
src=P('tmp/world.htm')
h=src.read_text()
def swap(a,b):
 global h
 assert h.count(a)==1,(a,h.count(a))
 h=h.replace(a,b)
up=edition!='old'
swap('else renderer.render(world,cam)\n native?.resolve()', 'else affordable()\n native?.resolve()')
swap('const r1=(()=>{',read('../ranges.js')+'\n'+read('setup.js')+'\nconst upgraded='+str(up).lower()+';\nconst r1=(()=>{')
swap(' gas.renderOrder=1',' gasMat=gas.material;gas.renderOrder=1')
swap(' finish(bed)',' sleeveMat=mat;finish(bed)')
if up and edition!='trim':
 swap('const r2=(()=>{','const gemCode='+json.dumps(read('../gem.glsl').replace('direct*gVis(p,n)','direct'))+'\n'+read('light.js')+'\nconst r2=(()=>{')
 swap('varying vec3 A,N,P,C;\n varying float K;\n uniform sampler2D stone;', '${gemCode}\n varying vec3 A,N,P,C;\n varying float K;\n uniform sampler2D stone;')
 swap('col+=vec3(1.,.49,.21)*hotspot.w*(.82+max(0.,n.y));','col+=inherit(vec3(1.,.49,.21)*hotspot.w*(.82+max(0.,n.y)),P,n,e,c,.7,1.,0.);')
 swap('uniforms:{...shared,heat}', 'uniforms:{...shared,...gU,heat}')
 art=read('studies/'+edition+'.js')
 assert len(art.encode())<=5600
 swap(' const passes=[r1,r2,r3,r4]',art+'\nbundle();if(issued.length>2||samples>28||samples<18)throw Error("cap");\ngasMat.fragmentShader=gasMat.fragmentShader.replace("/30.;","/"+samples+".;").replace("i<30;","i<"+samples+";");\n const passes=[r1,r2,r3,r4,illuminate,art]')
else:swap(' const passes=[r1,r2,r3,r4]', 'const samples=30;\n const passes=[r1,r2,r3,r4]')
swap('function expose(t){','function expose(t,eye,look){\n daylight.select(look)')
swap(' braceRhino(p,PI,t,2.25,4.04,5.58)',' if(eye)lens(relative(p,...eye.slice(0,3)),relative(p,...eye.slice(3,6)),eye[6],0)\n braceRhino(p,PI,t,2.25,4.04,5.58)')
h=h[:h.index('try {\n const job=await (await fetch(\'/job\')).json()')]+read('record.js')+'\n'+h[h.index("}catch(e){document.querySelector('#loading')"):]
src.write_text(h)
sets={'D':(None,2),'E':([9.05,8.225,14.9,-.5,9.4,0,40],2),'High':(None,1),'Night':(None,3),'Far':([-17.6,6,44,-.55,9.85,1.5,33],2),'Back':([3,9,-18,-.5,9.4,0,41],2),'F':([-9.6,6,14.5,-.4,10.5,0,36],2)}
take=[16,20,22,28,36,52,122,222,322,422,522,622]
if task=='all':take+=list(range(76))
elif task=='pilot':take=[16,20,22,28,36,52,122,622]
elif task=='bench':take=[16,22,34,16,19,22,25,29,33,39,51,22,16,51,39,33,29,25,22,19]
elif task!='takes':take=list(map(int,task.split(',')))
def make(j,i):
 v=list(sets)[i//100];eye,look=sets[v];n=i%100
 return [j if task=='bench' else i,3.44+n/30,v,eye,look,n,task=='bench']
job=[make(j,i) for j,i in enumerate(take)]
job=list({x[0]:x for x in job}.values())
job=[x for x in job if not (r.root/('%03d.json'%x[0])).exists()]
while job:
 batch=job[:24];job=job[24:]
 for attempt in range(2):
  if r.capture(batch):break
  batch=[x for x in batch if not (r.root/('%03d.json'%x[0])).exists()]
  if not batch:break
 else:raise RuntimeError('failed')
