"""Build the self-contained character study in this directory."""
from pathlib import Path as P
from base64 import b64encode
import json,sys
root=P('../..')
vendor=root/'control/public/vendor/three'
def find(p):
    p=P(p)
    if p.exists():return p
    if p.name in ['stage.mjs','gpu.mjs']:return P('../pixel-to-play-04c')/p
    if p.name=='drape.mjs':return P('../pixel-to-play-04d')/p
    if p.parts[0]=='old':return P('../pixel-to-play-04d').joinpath(*p.parts[1:])
    if p.name in ['posts.mjs','watch.mjs','keeper.mjs']:return P('../pixel-to-play-03g')/p
    if p.name=='illumination.mjs':return P('../pixel-to-play-03e')/p
    if p.name=='gpu.mjs':return P('../pixel-to-play-03c')/p
    if p.name in ['scene.mjs','governor.mjs']:return P('../pixel-to-play-03b')/p
    if p.name=='ladder.mjs':return P('../pixel-to-play-03a')/p
    return vendor/p
def data(s,kind='text/javascript'):
    return 'data:'+kind+';base64,'+b64encode(s).decode()
def module(p):return data(find(p).read_bytes())
mod=find('three.module.min.js').read_text().replace('./three.core.min.js','three-core')
engine=P('engine.mjs') if P('engine.mjs').exists() else root/'research/rendering-24a/kit/engine.mjs'
if P('adaptive.mjs').exists():adaptive=P('adaptive.mjs').read_text()
else:
    merit=(root/'world/render/merit.mjs').read_text()
    i=merit.index('export function adaptiveGas')
    adaptive=merit[i:merit.index('\n}',i)+2]
modules={k:module(k+'.mjs') for k in 'watch posts keeper illumination governor ladder gpu stage drape'.split()}
modules.update({'three-core':module('three.core.min.js'),'three':data(mod.encode()),'machine':module(engine),'adaptive':data(adaptive.encode()),'slate1':module('b/scene.mjs')})
for name in ['reed']:
    modules[name]=module(name+'/swordsman.mjs')
    modules['old'+name]=module('old/'+name+'/swordsman.mjs')
modules['flint']=data(b"import {build as make} from 'reed';export function build(T){return make(T,1)}")
modules['oldflint']=modules['oldreed']
art=data(P('concept.png').read_bytes(),'image/png') if P('concept.png').exists() else ''
page=P('shell.tpl').read_text().replace('MAPDATA',json.dumps({'imports':modules})).replace('ARTDATA',art)
notice=(P('THREE-LICENSE') if P('THREE-LICENSE').exists() else vendor/'LICENSE').read_text()
for n in ['NOTICE','LICENSE']:
    f=P(n) if P(n).exists() else root/n
    if f.exists():notice+=f.read_text()
P(sys.argv[1] if len(sys.argv)>1 else 'Kurotani-04E.html').write_text(page+'\n<!--'+notice+'-->')
