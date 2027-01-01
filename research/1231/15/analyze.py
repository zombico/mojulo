"""Count submissions, then compare the final image at each display opportunity."""
from pathlib import Path
import json,sys
from PIL import Image,ImageChops
root=Path(sys.argv[1])
def read(file):return json.loads((root/file).read_text())
def diff(f,g):
    a,b=Image.open(f),Image.open(g)
    assert a.size==b.size==(840,585) and a.mode==b.mode=='RGBA'
    channels=ImageChops.difference(a,b).split()
    peak=channels[0]
    for c in channels[1:]:peak=ImageChops.lighter(peak,c)
    return [840*585-peak.histogram()[0],peak.getextrema()[1]]
def take(name):
    trace=read(name+'/trace.json')
    motion=trace['motion']
    # The last draw at each timestamp is the one which can be displayed.
    poses=list({r['t']:r for r in motion}.values())
    assert len(poses)==6 and all(r['bytes']>0 for r in poses)
    assert len(motion)==(11 if name=='reference' else 6)
    shots=trace['initial']+poses+trace['eyes']+sum([trace['lamp'+str(i)] for i in [1,2,0]],[])
    assert len(shots)==21
    width=2 if name=='auto' else 4
    assert set(trace['widths'])=={width}
    assert all(r['k']==width and sorted(r['on'])==[0,1] for r in shots)
    stats=dict(width=width,renders=len(motion),draws=sum(r['draws'] for r in motion),uploads=sum(r['bytes'] for r in motion),
        ranks=shots[-1]['picks'],movedRanks=trace['eyes'][-1]['picks']-poses[-1]['picks'],
        hashes=[r['sha'] for r in shots])
    print(name,{k:v for k,v in stats.items() if k!='hashes'},flush=True)
    return trace,shots,stats
ref,frames,scores=take('reference')
results={'reference':scores}
for name in sys.argv[2:] or ['auto','schedule','retain']:
    trace,shots,m=take(name)
    assert ref['turn']['actors']==trace['turn']['actors']
    assert scores['uploads']==m['uploads']==trace['turn']['bytes']
    assert trace['turn']['shared']==5
    assert [(f['t'],f['on'],f['bytes']) for f in frames]==[(s['t'],s['on'],s['bytes']) for s in shots]
    m['differences']=[diff(root/'reference'/a['file'],root/name/b['file']) if a['sha']!=b['sha'] else [0,0] for a,b in zip(frames,shots)]
    print(name,[(i,d) for i,d in enumerate(m['differences']) if d[0]],flush=True)
    results[name]=m
if len(results)==4:
    stats=read('static/views.json')
    for k,(before,after) in stats.items():
        assert all(b['slots']==a['slots'] and b['width']==4 and a['width']==dict(one=1,plain=2,overflow=4)[k] for b,a in zip(before,after))
    assert len({tuple(sorted(s['slots'])) for s in stats['overflow'][0]})>1
    print('static',[(k,[a['diff'] for a in pair[1]]) for k,pair in stats.items()])
    assert all(not d[0] for k in results for d in results[k].get('differences',[]))
    assert all(v['diff']==0 for _,after in stats.values() for v in after)
    for k in ['auto','schedule','retain']:
        assert results[k]['movedRanks']==(5 if k=='retain' else 0)
        del results[k]['hashes']
    intermediate=[diff(root/'reference'/ref['motion'][i]['file'],root/'reference'/ref['motion'][i-1]['file']) for i in [1,3,5,7,9]]
    data=dict(variants=results,intermediateVsPrevious=intermediate,price=read('price.json'),exports=read('exports.json'),
        static=read('static/static.json'),views=stats,room=read('create.json'))
    (root/'results.json').write_text(json.dumps(data,indent=2)+'\n')
