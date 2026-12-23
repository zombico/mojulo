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
from landscape import panels
js=module('C','cards.js','',','.join(re.findall(r'^export (?:const|function) (\w+)',read('cards.js'),re.M)))+module('K','kernel.js','C','poleCard,newState,step,BTN,POLES,poseOf')+module('L','lab.mjs','K','cards,body')+module('R','rules.mjs','K','active,begin,pad,state,custom').replace('const {body}=K','const {body}=L')
js+=module('G','core.mjs','K','ranges,starts,script,play,wins').replace('const {begin,state}=K','const {begin,state}=R')
js+='const {records}='+read('results.json')+',follow='+read('follow.json')+',fifth='+read('fifth.json')+';\n'+read('ui.js')
Path('Game-Director-03.html').write_text(read('page').replace('PLOTS',panels).replace('LICENSE_TEXT',html.escape(read('NOTICE')+'\n'+read('LICENSE'))).replace('BUNDLE',js)+'</script></html>')
