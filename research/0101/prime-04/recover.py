"""Unscored control. Keep the gestures and scale their coordinates together."""
import copy,json,sys,subprocess,sqlite3,fcntl,os
from pathlib import Path
from costs import cost,translate
work=Path(sys.argv[1]).resolve()
cfg=json.loads((work/'config.json').read_text())
slot,number,layer=sys.argv[2:5]
d=work/('control'+slot)
d.mkdir(exist_ok=True)
with sqlite3.connect(work/'29/game.sqlite') as src,sqlite3.connect(d/'game.sqlite') as dest:
    src.backup(dest)
calls=json.loads((work/slot/'log.json').read_text())
args=json.loads(calls[int(number)-1]['argv'][-1])
if 'tool' in args:args=args['args']
p=translate(args['rehearse']['painting'])
def resize(p,scale):
    q=copy.deepcopy(p)
    q['w']=round(p.get('w',640)*scale)
    q['h']=round(p.get('h',360)*scale)
    for part in q['layers']:
        if 'offset' in part:part['offset']=[round(v*scale) for v in part['offset']]
        for m in part['marks']:
            m['points']=[[round(v*scale,5) for v in point] for point in m['points']]
            if m.get('tool')!='fill':m['width']=max(.5,m.get('width',6)*scale)
            if m.get('tool')=='dots':m['spacing']=max(2,m.get('spacing',8)*scale)
    return q
for factor in [1,.875,.75,.625,.5,.375,.25]:
    q=resize(p,factor) if factor<1 else copy.deepcopy(p)
    if cost(q)['estimate']<=64000000:break
removed=0
for part in q['layers']:
    for m in part['marks']:
        path=m['points']
        m['points']=[v for i,v in enumerate(path) if not i or path[i-1]!=v]
        removed+=len(path)-len(m['points'])
        assert len(m['points'])>=(3 if m.get('tool')=='fill' else 2)
args['rehearse']['painting']=q
stats={'seat':slot,'operation':int(number),'factor':factor,'original':cost(p),'scaled':cost(q),'accent':layer,'repeatVerticesRemoved':removed}
env=dict(os.environ,HOME=str(d),MOJULO_HOME=str(d),MOJULO_DATA_DIR=str(d),MOJULO_OUTCOMES_DIR=str(d/'art'),SQLITE_PATH=str(d/'game.sqlite'),MOJULO_PACKS='creative',MOJULO_TOOL_PACKS='on',MOJULO_CHROMIUM=str(d/'no-browser'),NODE_DISABLE_COMPILE_CACHE='1')
with (work/'serial.lock').open('a') as lock:
    fcntl.flock(lock,fcntl.LOCK_EX)
    for name in ['on','off']:
        if name=='off':next(l for l in q['layers'] if l['id']==layer)['opacity']=0
        out=subprocess.check_output(['node','--max-old-space-size=410','--max-semi-space-size=3',work/'retry.mjs',cfg['current']],cwd=d,input=json.dumps(args).encode(),env=env,timeout=120)
        rep=json.loads(out)
        assert rep['ok'] and rep['report']['guide']['tick']==149
        stats[name]=Path(rep['path']).parent.name
        print(name,stats[name],flush=True)
(d/'result.json').write_text(json.dumps(stats,indent=2))
