from pathlib import Path as P
import json,base64
r=lambda n:P(n).read_text()
def inline(n,t='text/javascript'):
 return 'data:'+t+';base64,'+base64.b64encode(P(n).read_bytes().replace(b'from"./three.core.min.js"',b'from"core"') if t=='text/javascript' else P(n).read_bytes()).decode()
shared="const plan="+r('Bellwater.json')+";\n"+r('shape.js')+r('sculpt.js')+r('world.js')+r('walk.js')
P('model.mjs').write_text("import * as T from './three.module.min.js';const audit=true;\n"+shared+'\nexport {plan,triangles,surfaces,route,lower,step,ground,ceiling,areas,physical,blocks,valid,queries};')
if P('ui.js').exists():
 P('Sky-S19.html').write_text(r('page').replace('IMPORTS',json.dumps({'imports':{'three':inline('three.module.min.js'),'core':inline('three.core.min.js')}})).replace('CLAY_REFERENCE',inline('B.png','image/png'))+shared+'\nfunction original(){\n'+r('shape.js')+r('original.js')+'\nreturn {triangles,tones}}\n'+r('ui.js').replace('FINAL_DELTA',r('Sky-S19-Delta.json')).replace('DEEP_DELTA',r('Deep-lip.json'))+'</script></html>')
