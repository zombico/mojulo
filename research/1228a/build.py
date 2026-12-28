"""Build Kurotani from the checked-in studies. No network, npm install or bundler."""
import base64,json,sys
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parents[1]
vendor=root/'control/public/vendor/three'
kit=root/'packages/visit/kit'
sys.path.insert(0,str(kit))
from pack import pack

def page(village='Slate',overrides=None):
    if village not in ('Slate','Cedar'):raise ValueError(village)
    def study(id):return root/'research'/('pixel-to-play-'+id)
    def module(text):
        return 'data:text/javascript;base64,'+base64.b64encode(text.encode()).decode()
    src={n:(study('03g')/(n+'.mjs')).read_text() for n in ('watch','posts','keeper')}
    src['village']=(study('03b')/('b' if village=='Slate' else 'a')/'scene.mjs').read_text()
    src['three-core']=(vendor/'three.core.min.js').read_text()
    src['three']=(vendor/'three.module.min.js').read_text().replace('./three.core.min.js','three-core')
    src['machine']=(root/'research/rendering-24a/kit/engine.mjs').read_text()
    src['gpu']=(study('04c')/'gpu.mjs').read_text()
    merit=(root/'world/render/merit.mjs').read_text()
    i=merit.index('export function adaptiveGas')
    src['adaptive']=merit[i:merit.index('\n}',i)+2]
    src['drape']=(study('04d')/'drape.mjs').read_text()
    for n in ('reed','flint'):src[n]=(study('04d')/n/'swordsman.mjs').read_text()
    for n in ('simulation','display'):src[n]=(here/(n+'.mjs')).read_text()
    for name,old,new in overrides or []:
        assert src[name].count(old)==1,old
        src[name]=src[name].replace(old,new)
    imports={k:module(v) for k,v in src.items()}
    licenses='\n'.join(f.read_text() for f in (vendor/'LICENSE',root/'NOTICE',root/'LICENSE'))
    html=(here/'game.tpl').read_text().replace('LICENSES',licenses.replace('--','- -'))
    return pack(html.replace('VILLAGE',village).replace('MODULES',json.dumps({'imports':imports})))

if __name__=='__main__':
    Path(sys.argv[1]).write_text(page(sys.argv[2] if len(sys.argv)>2 else 'Slate'))
