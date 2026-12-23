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
js=module('C','cards.js','',','.join(re.findall(r'^export (?:const|function) (\w+)',read('cards.js'),re.M)))+module('K','kernel.js','C','poleCard,newState,step,BTN,POLES,poseOf')+module('L','lab.mjs','K','cards,body')+module('R','rules.mjs','K','active,begin,pad,state,custom').replace('const {body}=K','const {body}=L')
later={d:json.loads(read('delayed.json' if d==50 else f'wait{d}.json')) for d in range(10,61,10)}
js+='const {worlds,matrix,fifth}='+read('matrix.json')+',later='+json.dumps(later)+';\n'+read('ui.js')
Path('Game-Director-02.html').write_text(read('page').replace('LICENSE_TEXT',html.escape(read('NOTICE')+'\n'+read('LICENSE'))).replace('BUNDLE',js)+'</script></html>')
