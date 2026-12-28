"""Run from this study directory in a Mojulo checkout. No package installation needed."""
from pathlib import Path as P
from base64 import b64encode
import json,sys
root=P('../..')
vendor=root/'control/public/vendor/three'
def find(p):
    p=P(p)
    if p.exists():return p
    if p.name=="illumination.mjs":return P("../pixel-to-play-03e")/p
    if p.name=='gpu.mjs':return P('../pixel-to-play-03c')/p
    prior=P('../pixel-to-play-03a')
    if p.name in ['scene.mjs','governor.mjs']:return P('../pixel-to-play-03b')/p
    if p.name=='base.mjs':return prior/p.parent/'scene.mjs'
    if p.name=='ladder.mjs':return prior/p
    return vendor/p
def data(s,kind='text/javascript'):
    return 'data:'+kind+';base64,'+b64encode(s).decode()
def module(p):return data(find(p).read_bytes())
def art(p):return data(P(p).read_bytes(),'image/png') if P(p).exists() else ''
mod=find('three.module.min.js').read_text().replace('./three.core.min.js','three-core')
engine=P('engine.mjs') if P('engine.mjs').exists() else root/'research/rendering-24a/kit/engine.mjs'
if P('adaptive.mjs').exists():adaptive=P('adaptive.mjs').read_text()
else:
    merit=(root/'world/render/merit.mjs').read_text()
    i=merit.index('export function adaptiveGas')
    adaptive=merit[i:merit.index('\n}',i)+2]
modules={'watch':module('watch.mjs'),'posts':module('posts.mjs'),'keeper':module('keeper.mjs'),'illumination':module('illumination.mjs'),'governor':module('governor.mjs'),'three-core':module('three.core.min.js'),'three':data(mod.encode()),'ladder':module('ladder.mjs'),'machine':module(engine),'adaptive':data(adaptive.encode()),'gpu':module('gpu.mjs')}
for n,i in [('a','cedar'),('b','slate')]:
    modules[i+'1']=module(n+'/scene.mjs')
page=P('shell.tpl').read_text().replace('MAPDATA',json.dumps({'imports':modules})).replace('ARTDATA',art('target.png'))
for i,n in enumerate(['a','b']):page=page.replace('FEEDBACK'+'AB'[i],art(n+'/feedback.png'))
notice=(P('THREE-LICENSE') if P('THREE-LICENSE').exists() else vendor/'LICENSE').read_text()
for n in ['NOTICE','LICENSE']:
    f=P(n) if P(n).exists() else root/n
    if f.exists():notice+=f.read_text()
P(sys.argv[1] if len(sys.argv)>1 else 'Kurotani-03G.html').write_text(page+'\n<!--'+notice+'-->')
