"""Record only public calls and derived observations. Omit local paths, runtimes and DBs."""
from pathlib import Path
import json,sys,hashlib,subprocess
from optics import compare
root=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def read(path):return json.loads(path.read_text())
def ledger(role,n):
    log=root/role/'logs'/str(n)
    assert (log/'closed').exists()
    assert sha(root/role/'visit.py')==sha(here/'../../1228f/loop/visit.py')
    result=[]
    for i,c in enumerate(read(log/'calls.json'),1):
        cmd=c['argv']
        reply=(log/f'reply-{i}').read_text()
        rec=dict(call=i,exit=c['exit'],command=cmd[:-1],input=json.loads(cmd[-1])) if cmd[-1].startswith('{') else dict(call=i,exit=c['exit'],command=cmd)
        rec['replyBytes']=len(reply.encode())
        try:x=json.JSONDecoder().raw_decode(reply.lstrip())[0]
        except ValueError:x=None
        if isinstance(x,dict):
            for key in ('ok','ref','kind','format','bytes','versions','observation'):
                if key in x:rec[key]=x[key]
        for key,ext in [('frame','png'),('page','html'),('recipe','json')]:
            p=log/f'{key}-{i}.{ext}'
            if p.exists():rec[key]=sha(p)
        if 'frame' in rec:
            assert rec['frame']==c['png'] and rec['observation']['sha256']==rec['page']
        assert '/workspace/' not in json.dumps(rec)
        result.append(rec)
    return result
def extract(s,tag):return json.JSONDecoder().raw_decode(s.split(tag,1)[1])[0]
def state(role,folder):
    info=read(root/(role+'.json'))
    for k,h in info['files'].items():assert sha(root/folder/k)==h
    stage=(root/folder/'world.html').read_text()
    m=read(root/folder/'recipe.json')
    f=extract(stage,'const F = ')
    return dict(**info,manifest=m,camera=extract(stage,'const CAMS = '),walk=extract(stage,'const WALK = '),
                lamps=f['lights'],flames=extract(stage,'const FL = '),
                fit=json.loads(subprocess.check_output(['node',here/'fit.mjs',root/folder/'recipe.json'])))
out=dict(kit='4.0.0-rc.4.1231.9',archive=read(here/'../18/results.json')['archive'],
         adapter=sha(here/'../../1228f/loop/visit.py'),briefs=sha(here/'commissions.json'),
         maker=ledger('maker',2),heir=ledger('heir',1),source=state('maker','parcel'),revision=state('heir','revised'))
def delta(a,b,path=''):
    if a==b:return []
    if isinstance(a,dict) and isinstance(b,dict) and a.keys()==b.keys():
        return [v for k in a for v in delta(a[k],b[k],path+'/'+k)]
    if isinstance(a,list) and isinstance(b,list) and len(a)==len(b):
        return [v for i in range(len(a)) for v in delta(a[i],b[i],path+'/'+str(i))]
    return [path]
def groups(folder):
    return {g['name']:g for g in extract((root/folder/'world.html').read_text(),'const GROUPS = ')}
a,b=groups('parcel'),groups('revised')
assert a.keys()==b.keys()
out['renderChanges']={k:delta(a[k],b[k]) for k in a}
out['recipeChanges']=delta(out['source']['manifest'],out['revision']['manifest'])
out['replays']={}
for label in ('first','inherit','final'):
    path=root/'check'/label
    item=read(path/'receipt.json')
    assert item['html']==sha(path/'world.html')
    for direction in ('orbit','reverse'):
        item[direction]=read(path/(direction+'.json'))
        item['views'][direction]=item[direction]['rgb']
    out['replays'][label]=item
def diff(a,b):
    return {key:compare(root/'check'/a/(key+'.png'),root/'check'/b/(key+'.png'))
            for key in ('spawn','far','orbit','reverse') if (root/'check'/b/(key+'.png')).exists()}
out['inheritance']=diff('first','inherit')
out['edit']=diff('first','final')
(root/'results.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
print(out['inheritance'],out['edit'])
