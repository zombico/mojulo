from pathlib import Path as P
import base64,json,re
read=lambda f:P(f).read_text()
def wrap(s):return '(()=>{\n'+re.sub(r'^import .*|\bexport\s+','',s,flags=re.M)+'\nreturn build})()'
js='const original='+wrap(read('Original/world.mjs'))+',donor='+wrap(read('Right/world.mjs'))+';\nconst builders=[original,donor,'+wrap(read('probe.mjs')+'\n'+read('merge.mjs'))+'];\n'
for name,obj in dict(evidence=json.loads(read('evidence.json')),audit=json.loads(read('Sky-S07-Review.json')),titles=['Frozen · S05 C','Donor · S06 B','Merged · S07'],painting=('data:image/png;base64,'+base64.b64encode(P('kit/vision.png').read_bytes()).decode() if P('kit/vision.png').exists() else ''),promptText=read('prompt.txt')).items():js+='const '+name+'='+json.dumps(obj)+';\n'
P('Sky-S07.html').write_text(read('page')+js+read('gl.js')+'\n'+read('viewer.js')+'\n</script></html>')
