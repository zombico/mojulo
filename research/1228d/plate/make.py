import json,pathlib,sys
from pathlib import Path
import os
s=Path(os.environ['SURVEY']).read_text()
s=s.replace('resolution:2048,range:3100','resolution:1024,range:3100')
def sub(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
q="}catch(e){document.querySelector('#loading')"
sub(q,Path('scene.js').read_text()+'\n'+q)
sub("frame.set(u.load.value,116)","frame.set(u.load.value,116);frame.set(window.strikeFrame||[0,0,0,0,0,0,0,0],120)")
sub("+(name==='screened')],base+20)","o===window.wound?2:+(name==='screened')],base+20)")
sub('return air(c,p);\\n}\\n@fragment fn cockpit',json.dumps(Path('damage.wgsl').read_text())[1:-1]+'return air(c,p);\\n}\\n@fragment fn cockpit')
sub("const im=texture.image,w=im.width,h=im.height","const im=texture.image,w=Math.min(1024,im.width),h=Math.min(1024,im.height)")
sub('g.drawImage(im,0,0)\n  const rgba','g.drawImage(im,0,0,w,h)\n  const rgba')
Path('test.html').write_text(s)
