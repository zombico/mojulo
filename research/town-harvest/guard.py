from score_helpers import *
import subprocess as sp
p=Path('work/frames.json')
frames=json.loads(p.read_text())
plan=json.load(open('results.json'))
a=sp.check_output(['node','example.mjs']).decode().splitlines()[0].split()
order,triangles=a[-2:]
guard=render('01',order,960,12)
ref=render('01','22222',960,12)
plan['protectedPost']={'order':order,'triangles':int(triangles),'spent':sum(map(int,order)),'adaptive':mse(guard,ref)}
print(plan['protectedPost'])
frames['01'][order]=packed(guard)
p.write_text(json.dumps(frames))
Path('results.json').write_text(json.dumps(plan,indent=1))
