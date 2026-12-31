"""Collect receipts after visits. This process never runs a studio action."""
from pathlib import Path
import sys,json,hashlib,re
from PIL import Image,ImageChops
here=Path(__file__).resolve().parent
prior=here.parent.parent/'1228f'/'craft'
baseline=json.loads((prior/'results.json').read_text())
root=Path(sys.argv[1])
logs=root/'logs'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def parse(s):
    try:return json.JSONDecoder().raw_decode(s.lstrip())[0]
    except (ValueError,TypeError):return {}
def request(argv):
    if argv[0]=='call':
        v=parse(argv[2])
        if 'manual' in v:return 'help '+str(v['manual']),v
        return v.get('tool',argv[1]),v.get('args',v)
    args=argv[1:]
    data={}
    if '--manual' in args:
        return 'help '+args[args.index('--manual')+1],data
    if '--json' in args:
        i=args.index('--json')
        data=parse(args[i+1])
        args=args[:i]
    if args and (args[0].startswith('pack_') or args[0]=='call') and len(args)>1:
        return args[1],data
    return ' '.join(args)[:120],data
def difference(a,b):
    a,b=[Image.open(f).convert('RGB') for f in [a,b]]
    if a.size!=b.size:return {'resized':True}
    r,g,b=ImageChops.difference(a,b).split()
    peak=ImageChops.lighter(ImageChops.lighter(r,g),b)
    return {'pixels':a.width*a.height,'over12':sum(peak.histogram()[13:]),'max':peak.getextrema()[1]}

def river_files():
    # Measure only the last write per path, where the file still exists.
    clock=root/'clock.json'
    if not clock.exists():return {}
    times=json.loads(clock.read_text())
    out={}
    for n in (3,6):
        for f in sorted((root/'homes'/str(n)/'state/data/outcomes').glob('*/*.html')):
            t=f.stat().st_mtime
            for key,span in times.items():
                if key.startswith(str(n)+'-') and span.get('start',t+1)<=t<=span.get('end',t-1):
                    out[key]=dict(page=sha(f),name=f.name,bytes=f.stat().st_size,
                                  untilWriteMs=round((t-span['start'])*1000),
                                  afterWriteMs=round((span['end']-t)*1000))
    return out

def collect(n):
    folder=logs/str(n)
    original=baseline[str(n)]
    info={'brief':original['brief'],'surface':original['surface'],'orientation':sha(folder/'intro'),'calls':[]}
    assert info['surface']==('CLI' if n%2 else 'MCP')
    calls=json.loads((folder/'calls.json').read_text())
    assert 0<len(calls)<=6
    for i,c in enumerate(calls,1):
        argv=c['argv']
        assert (argv[0]=='call')==(n%2==0)
        tool,args=request(argv)
        assert c['exit'] is not None,(n,i)
        raw=(folder/f'reply-{i}').read_text()
        reply=parse(raw)
        if not isinstance(reply,dict):reply={}
        record={'tool':tool,'exit':c['exit'],'requestSHA':hashlib.sha256(json.dumps(argv).encode()).hexdigest()}
        if 'manual' in args:record['tool']='help '+str(args['manual'])
        if isinstance(reply.get('brief'),dict):
            record['brief']={k:reply['brief'][k] for k in ['read','unread'] if k in reply['brief']}
        if isinstance(reply.get('stats'),dict) and reply.get('kind')=='geocube':
            stats=reply['stats']
            record['terrain']={k:stats[k] for k in ('grass','stones') if k in stats}
            if isinstance(stats.get('terrain'),dict):record['terrain']['rivers']=stats['terrain'].get('rivers')
        if isinstance(reply.get('bytes'),int):record['bytes']=reply['bytes']
        if reply.get('ok') is True:record['ok']=True
        for key in ('ref','kind','format','observe','id'):
            value=reply.get(key,args.get(key))
            if isinstance(value,(str,bool)):record[key]=value
        if isinstance(args.get('manifest'),dict):record['kind']=args['manifest'].get('kind')
        if isinstance(args.get('patch'),list):record['paths']=[v.get('path') for v in args['patch'] if isinstance(v,dict)]
        if c['exit']!=0 or reply.get('ok')==False:
            message=str(reply.get('error') or raw.strip().split('\n')[0] or 'No reply')
            record['error']=re.sub(r'/[^ ]*/','…/',message[:220])
        for k,name,ext in [('page','page','html'),('recipe','recipe','json'),('image','frame','png')]:
            path=folder/f'{name}-{i}.{ext}'
            if path.exists():record[k]=sha(path)
        # Optional operator-side copy made after timeout, before another call
        # could overwrite the output. It never counts as a page or image.
        outside=root/'outside'/f'{n}-{i}'
        if c['exit']==124 and outside.exists():
            record['outside']={p.name:sha(p) for p in sorted(outside.glob('*.html'))}
        obs=reply.get('observation')
        if obs:
            record['observation']={k:obs[k] for k in ('captured','width','height','sha256','viewport','retried','reason') if k in obs}
            if 'page' in record and obs.get('sha256'):assert obs['sha256']==record['page']
            if obs['captured']:
                assert record.get('image')==c['png']
                assert Image.open(folder/f'frame-{i}.png').size==(obs['width'],obs['height'])
        if 'image' in record:assert record['image']==c['png']
        record['observed']=bool(c['exit']==0 and obs and obs.get('captured') and c.get('png') and record.get('ref'))
        info['calls'].append(record)
    frames=[j for j,r in enumerate(info['calls'],1) if r['observed']]
    info['frames']=frames
    pairs=[]
    for j,k in zip(frames,frames[1:]):
        a,b=info['calls'][j-1],info['calls'][k-1]
        edits=[i for i in range(j+1,k) if info['calls'][i-1]['tool'] in ('update_sketch','update_character') and
               info['calls'][i-1].get('ref')==a['ref'] and info['calls'][i-1]['exit']==0 and
               info['calls'][i-1].get('ok') and not info['calls'][i-1].get('error')]
        if (a['ref']==b['ref'] and edits and all('recipe' in r and 'page' in r for r in [a,b])
              and a['recipe']!=b['recipe'] and a['page']!=b['page']):
            pairs.append({'from':j,'to':k,'edits':edits,'ref':a['ref'],
                          **difference(folder/f'frame-{j}.png',folder/f'frame-{k}.png')})
    info['pairs']=pairs
    return info
if __name__=='__main__':
    assert sha(root/'visit.py')==sha(prior.parent/'loop/visit.py')
    visits={str(i):collect(i) for i in range(1,11)}
    result={'briefs':sha(prior/'briefs.json'),'adapter':sha(root/'visit.py'),
      'observationModule':sha(root/'kit/studio/node_modules/mojulo/lib/mcp/tools/visual-observation.js'),
      'riverLastWrites':river_files(),
      'worldRuntime':json.loads((root/'pack.json').read_text())['version'],'visits':visits}
    for n,d in visits.items():print(n,d['brief'],len(d['calls']),d['frames'],d['pairs'])
    (root/'results.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
