"""Summarize independent visits. Read the adapter logs, reopen copies of saves,
and compare offline pages with an independent clock. No charge to visitors."""
import hashlib,sys,os,json,sqlite3,subprocess,shutil,tempfile
from pathlib import Path
from PIL import Image
import numpy as np
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
load=lambda f: json.loads(f.read_text())
sha=lambda b: hashlib.sha256(b).hexdigest()
briefs=load(here/'briefs.json')
original=load(root/'seed.json')
source=load(here/'room.json')

def inspect(run,home):
    agent=run/'kit/studio/node_modules/mojulo/lib/prime-world/agent.mjs'
    with tempfile.TemporaryDirectory(dir=root) as folder:
        save=Path(folder)/'copy'
        shutil.copytree(home/'state/data/mojulo-lite.db.prime-world',save)
        assert [f.name for f in save.iterdir()]==['beacon']
        p=subprocess.check_output(['node',agent,save],input=b'{"op":"inspect","ref":"beacon"}')
        obj=json.loads(p)
        assert obj['definition']==original['definition']
        s=obj['state']
        return dict(who=s['who'],place=s['at'],skills=s['context']['skills'],tick=obj['tick'],gas=s['gas'],revision=obj['revision'])

def decode(argv):
    if argv[0]=='call':
        args=json.loads(argv[2])
        if argv[1].startswith('pack_'):
            return args.get('tool','manual'),args.get('args',{})
        return argv[1],args
    if argv[1]!='call':return ' '.join(argv[1:3]),{}
    return argv[2],json.loads(argv[argv.index('--json')+1]) if '--json' in argv else {}

def views(run,i,log,frames):
    data=[]
    for number in frames:
        page=log/f'page-{number}.html'
        tag=run.name+'-'+str(i)+'-'+str(number)
        folder=root/'check'/tag
        if not (folder/'receipt.json').exists():
            subprocess.run([sys.executable,here.parent/'20/replay.py',root,tag+'='+str(page)],check=True)
        result=load(folder/'receipt.json')
        assert sha(page.read_bytes())==result['html']
        assert not result['errors'] and not result['external']
        data.append((folder,result))
    a,b=(load(log/f'recipe-{n}.json') for n in frames)
    stripped=json.loads(json.dumps(a))
    stripped['geocube'].pop('palette',None)
    assert stripped==source
    color=[m['lights'][0]['color'] for m in (a,b)]
    diff=[k for k in a if a[k]!=b[k]]
    a['lights'][0]['color']='#388cff'
    assert a==b
    report={}
    for lens in ['spawn','far']:
        pair=[]
        for folder,result in data:
            im=Image.open(folder/(lens+'.png')).convert('RGB')
            assert sha(im.tobytes())==result['views'][lens]
            pair.append(np.asarray(im,dtype=np.int16))
        delta=np.abs(pair[1]-pair[0])
        report[lens]=dict(over12=int((delta.max(axis=2)>12).sum()),
            blueMinusRed=[round(float((p[:,:,2]-p[:,:,0]).mean()),2) for p in pair])
    return dict(changed=diff,color=color,onlyLightColor=True,views=report,pages=[result for _,result in data])

def visit(label,i):
    run=root/label
    home=run/'homes'/str(i)
    log=run/'logs'/str(i)
    task=['scene','world','audit'][(i-1)//2]
    assert (home/'brief.txt').read_text()==briefs[task] and load(home/'room.json')==source
    logbook=load(log/'calls.json')
    assert 0<len(logbook)<=6
    calls=[]
    frames=[]
    for n,row in enumerate(logbook,1):
        name,args=decode(row['argv'])
        text=(log/f'reply-{n}').read_text()
        call=dict(tool=name,exit=row['exit'],characters=min(len(text),12000))
        if name=='update_sketch':call['method']='patch' if 'patch' in args else 'manifest'
        if name=='prime_world' and 'action' in args: call['action']=args['action']
        if name=='prime_world' and args.get('op')=='inspect' and row['exit']==0:
            answer=json.JSONDecoder().raw_decode(text)[0]
            call.update(tick=answer['tick'],skills=answer['state']['context']['skills'])
        if name=='export_model' and (log/f'page-{n}.html').exists():
            call.update(page=sha((log/f'page-{n}.html').read_bytes()))
        if name=='forward_context':
            guide=text.split('\n[mcp]')[0].strip()
            call.update(exact=args=={'intent':briefs[task]},route=guide.splitlines()[0],guideHash=sha(guide.encode()))
        if name=='prime_world':call.update(op=args.get('op'))
        if name in ['export_model','update_sketch']:call.update(ref=args.get('ref'))
        if row.get('png'):
            assert row['png']==sha((log/f'frame-{n}.png').read_bytes())
            call['capture']=row['png']
            frames.append(n)
        calls.append(call)
    with sqlite3.connect((home/'state/data/mojulo-lite.db').as_uri()+'?mode=ro',uri=True) as db:
        refs=[r[0] for r in db.execute('SELECT ref FROM sketches')]
    info=dict(arm=label,slot=i,transport='CLI' if i%2 else 'MCP',task=task,calls=calls,
        sketches=refs,reopened=inspect(run,home))
    if len(frames)==2:info['visual']=views(run,i,log,frames)
    return info

if __name__=='__main__':
    if len(sys.argv)>2:
        for item in sys.argv[2:]:
            label,slot=item.split('-')
            info=visit(label,int(slot))
            (root/(item+'.json')).write_text(json.dumps(info,indent=2)+'\n')
            print(item,info['reopened'],info.get('visual',{}).get('views'),flush=True)
    else:
        files=['intention.js','machine-guide.js','tools/context.js','server.js']
        for arm in ['base','focus']:
            assert (root/arm/'visit.py').read_bytes()==(here/'../../1228f/loop/visit.py').read_bytes()
        for name in files:
            assert (root/'focus/kit/studio/node_modules/mojulo/lib/mcp'/name).read_bytes()==(here/'../../../control/lib/mcp'/name).read_bytes()
        evidence=[here/f for f in ['briefs.json','room.json','probes.json','../../1228f/loop/visit.py']]
        evidence += [here/'../../../control/lib/mcp'/name for name in files]
        (root/'sources.json').write_text(json.dumps({str(f.relative_to(here)):sha(f.read_bytes()) for f in evidence},indent=2)+'\n')
        results=[visit(label,i) for label,count in [('base',4),('focus',6)] for i in range(1,count+1)]
        (root/'results.json').write_text(json.dumps(results,indent=2)+'\n')
