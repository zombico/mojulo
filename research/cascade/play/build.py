import json,base64,pathlib
P=pathlib.Path
projects=[json.loads(P(r+'/settlement.json').read_text())['data'] for r in ('old1','old2','base','a','b','c','a2','b2','c2','../start','../start')]
def mod(path,items):
 s=P('../../../'+path).read_text().replace('export {data as immutableData}','').replace('export function','function')
 return 'const {'+items+'}=(()=>{'+s+'\nreturn {'+items+'}})();\n'
js=mod('control/lib/world/contracts.js','createWorld')+mod('control/lib/world/clocks.js','createClocks')+mod('research/pcb-integration-01/site.mjs','evaluateSite')+mod('docs/pcb-04/engine.mjs','machine,full')
js+=mod('research/cascade/violet.mjs','violetRules,violetTurn,violetTargets')
urls={p.stem:'data:text/javascript;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted(P('../guides').glob('*.mjs'))}
html=P('template.html').read_text().replace('__MODULES__',json.dumps(urls)).replace('__FONT__',base64.b64encode(P('title.woff').read_bytes()).decode()).replace('__RUNTIME__',js).replace('__PROJECTS__',json.dumps(projects).replace('</','<\\/'))
P('Violet-Channel-4.0.html').write_text(html)
import html as escape
licenseText='Mojulo • Copyright 2026 Franz Ombico. Adapted for an offline game host.\n'+P('../../../LICENSE').read_text()+'\n'+P('OFL.txt').read_text()
P('Violet-Channel-4.0.html').write_text(html.replace('</main>','<details><summary>Licences</summary><pre style="white-space:pre-wrap;font-size:12px">'+escape.escape(licenseText)+'</pre></details></main>'))
