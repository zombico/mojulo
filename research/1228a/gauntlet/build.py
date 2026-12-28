"""Run the two real authoring comparisons. Bind a small chosen seed to the existing 1228a modules."""
from pathlib import Path as P
import importlib.util,sys,subprocess,json,base64,re
here=P(__file__).resolve().parent
root=here.parents[2]
spec=importlib.util.spec_from_file_location('keeper',here.parent/'build.py')
base=importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
def make(out,village):
    out.mkdir(parents=True,exist_ok=True)
    subprocess.run(['node','--max-semi-space-size=3','--optimize-for-size',here/'author.mjs',out,village],check=True)
    # Reuse the documented offline page and its exact renderer modules.
    raw=base.page(village)
    imports=json.loads(re.search(r'<script type="importmap">(.+?)</script>',raw)[1])['imports']
    for old in ['reed','flint','drape','display']:imports.pop(old)
    for n in ['crossing','projection','courier','drawing']:
        imports[n]='data:text/javascript;base64,'+base64.b64encode((here/(n+'.mjs')).read_bytes()).decode()
    licenses='\n'.join(f.read_text() for f in (base.vendor/'LICENSE',root/'NOTICE',root/'LICENSE'))
    seed=json.loads((out/'seed.json').read_text())
    # The author view can read the measurements. The simulation sees only seed.options.
    study=json.loads((out/'decisions.json').read_text())
    html=(here/'play.tpl').read_text()
    for k,v in [('__LICENSES__',licenses.replace('--','- -')),('__IMPORTS__',json.dumps({'imports':imports})),
                ('__SEED__',json.dumps(seed)),('__STUDY__',json.dumps(study))]:
        assert html.count(k)==1
        html=html.replace(k,v)
    dst=out/('Kurotani-Crossing-'+village+'.html')
    dst.write_text(base.pack(html))
    print(dst.name,dst.stat().st_size)
if __name__=='__main__':make(P(sys.argv[1]).resolve(),sys.argv[2] if len(sys.argv)>2 else 'Slate')
