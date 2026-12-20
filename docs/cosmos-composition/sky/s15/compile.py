from pathlib import Path as P
r=lambda n:P(n).read_text()
header="""import * as T from './three.module.min.js'
const {sin,cos,PI,hypot,max,min,abs}=Math,cl=(x,l,h)=>max(l,min(x,h)),fmt=x=>x.toFixed(2),V=(...a)=>new T.Vector3(...a)
const G={heights:[7.8,6.15,8.9,7.6]}
"""
common='const RULE='+r('rules.json')+'\n'+'\n'.join(r(k+'.js') for k in ['floors','scene','exporter','ray','hall','walk'])
P('physical.mjs').write_text(header+common+'\nexport {briefs,solve,floorPlate,checkClaims,oldHouse,layout,stairPlan,stair,walk,budget,cargo,column,nearRect,RULE}\n')
import json,base64
def mod(f):return 'data:text/javascript;base64,'+base64.b64encode(r(f).replace('from"./three.core.min.js"','from"core"').encode()).decode()
s=r('page').replace('IMPORTMAP',json.dumps(dict(imports={'three':mod('three.module.min.js'),'core':mod('three.core.min.js')}))).replace('GROUND_DATA',r('ground.json'))
P('Sky-S15.html').write_text(s+'\n'.join([r('screen.js'),common,r('inspector.js'),r('nav.js')])+'</script></html>')
