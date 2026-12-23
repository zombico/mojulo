import re,html
from pathlib import Path
def read(p):return Path(p).read_text()
def module(name,p,imports,exports):
 s=read(p)
 s=re.sub(r'^import (\{.*?\}) from .*$',r'const \1='+imports+';',s,flags=re.M)
 s=re.sub(r'^export \{.*$', '',s,flags=re.M)
 s=re.sub('^export ','',s,flags=re.M)
 return 'const '+name+'=(()=>{\n'+s+'\nreturn {'+exports+'}})();\n'
import json
js=module('C','cards.js','',','.join(re.findall(r'^export (?:const|function) (\w+)',read('cards.js'),re.M)))+module('K','kernel.js','C','poleCard,newState,step,BTN,POLES,poseOf')+module('L','lab.mjs','K','cards,body')+module('R','rules.mjs','K','active,begin,pad,state,inside,custom').replace('const {body}=K','const {body}=L')
rows=json.loads(read('view.json'))
for z in rows:
 for r in z['reviews']:del r['probes']
js+='const rows='+json.dumps(rows,separators=(',',':'))+',notes='+json.dumps([html.escape(read(x+'.txt')) for x in ['rook','tern','wren']])+';\n'+read('ui.js')
Path('Game-Director-04.html').write_text(read('page').replace('LICENSE_TEXT',html.escape(read('NOTICE')+'\n'+read('LICENSE'))).replace('BUNDLE',js)+'</script></html>')
