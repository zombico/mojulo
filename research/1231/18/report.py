"""Render a local evidence viewer using only delivered frames, STL boundaries and the exported video."""
from pathlib import Path
import sys,json,base64,subprocess
root,out=map(Path,sys.argv[1:])
def media(path,mime='image/png'):
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()
d=json.loads((root/'results.json').read_text())
data={k:media(root/(k+'.png')) for k in d['captures']}
movie=next(root.glob('animation/**/motion.mp4'))
data['movie']=media(movie,'video/mp4')
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',movie,'-vf',
    "select='eq(n,0)+eq(n,15)+eq(n,30)+eq(n,45)',scale=350:-1,tile=2x2",'-frames:v','1',root/'tower.png'],check=True)
data['poster']=media(root/'tower.png')
data['loops']=json.loads((root/'loops.json').read_text())
out.write_text(Path(__file__).with_name('viewer.html').read_text().replace('/*PAYLOAD*/null',json.dumps(data)))
