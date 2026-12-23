import re,html
from pathlib import Path
def read(p):return Path(p).read_text()
def module(name,p,imports,exports):
 s=read(p)
 s=re.sub(r'^import (\{.*?\}) from .*$',r'const \1='+imports+';',s,flags=re.M)
 s=re.sub(r'^export \{.*$', '',s,flags=re.M)
 s=re.sub('^export ','',s,flags=re.M)
 return 'const '+name+'=(()=>{\n'+s+'\nreturn {'+exports+'}})();\n'
js=module('C','cards.js','',','.join(re.findall(r'^export (?:const|function) (\w+)',read('cards.js'),re.M)))+module('K','kernel.js','C','poleCard,newState,step,BTN,POLES')+module('L','lab.mjs','K','cards,spawn,trial,yard,offsets,tasks')
js+='const {data,fifth}='+read('data.json')+',analog='+read('analog.json')+';\n'+read('ui.js')
Path('Studio-Bible-06.html').write_text(read('page').replace('LICENSE_TEXT',html.escape(read('NOTICE')+'\n'+read('LICENSE'))).replace('BUNDLE',js)+'</script></html>')
