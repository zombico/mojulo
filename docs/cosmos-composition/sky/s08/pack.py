from pathlib import Path as P
import base64,json,re
read=lambda f:P(f).read_text()
def wrap(s):return '(()=>{\n'+re.sub(r'^import .*|\bexport\s+','',s,flags=re.M)+'\nreturn build})()'
root='../s07/'
js='const original='+wrap(read(root+'Original/world.mjs'))+',donor='+wrap(read(root+'Right/world.mjs'))+',coast='+wrap(read(root+'probe.mjs')+'\n'+read(root+'merge.mjs'))+';\nconst builders=[coast,'+wrap(read('harbour.mjs'))+'];\n'
for name,obj in dict(painting=('data:image/png;base64,'+base64.b64encode(P('vision.png').read_bytes()).decode() if P('vision.png').exists() else ''),promptText=read('prompt.txt')).items():js+='const '+name+'='+json.dumps(obj)+';\n'
P('Sky-S08.html').write_text(read('page')+js+read('gl.js')+'\n'+read('viewer.js')+'\n</script></html>')
