"""Run on the visit homes and the independent installed-package replays. Needs Pillow."""
from pathlib import Path
import sys,json,sqlite3,hashlib,copy,itertools
from PIL import Image,ImageChops
here=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
baseline=read(here.parent/'prime-03/visit.json')
decision=read(here/'handoff.json')['recipe']['rehearse']['decision']
def manifests(home):
    with sqlite3.connect('file:'+str(home/'game.sqlite')+'?mode=ro',uri=True) as conn:
        return {r:hashlib.sha256(m.encode()).hexdigest() for r,m in conn.execute('SELECT ref,manifest_json FROM sketches')}
def recipe(p):return read(p/'recipe.json')
def check_pair(a,b):
    q=recipe(a)
    layers=q['rehearse']['painting'].get('layers',[])
    for i,l in enumerate(layers):
        if l.get('opacity',1)<=0:continue
        edit=copy.deepcopy(q)
        edit['rehearse']['painting']['layers'][i]['opacity']=0
        if edit!=recipe(b):continue
        assert all(sha(a/f)==sha(b/f) for f in ['ground.png','parts.png'])
        report=read(a/'placement.json')
        feet=report['guide']['feet']
        p=report['parts'][i]
        sx,sy,mw,mh=p['crop']
        u,v=p['at']
        image=Image.open(a/'painting.png').convert('RGB')
        off=Image.open(b/'painting.png').convert('RGB')
        delta=ImageChops.difference(image,off)
        full=Image.new('L',image.size)
        full.paste(Image.open(a/'parts.png').getchannel('A').crop((sx,sy,sx+mw,sy+mh)),(u,v))
        changed=delta.getbbox()
        if not changed:return
        r,g,blue=delta.split()
        diff=ImageChops.lighter(ImageChops.lighter(r,g),blue).point(lambda x:255 if x else 0)
        outside=ImageChops.subtract(diff,full.point(lambda v:255 if v else 0)).histogram()[255]
        x,y=map(round,feet)
        near=bool(diff.crop((x-2,y-2,x+3,y+3)).getbbox())
        return dict(on=a.name,off=b.name,layer=l['id'],size=image.size,marks=sum(len(l['marks']) for l in layers),
            layers=len(layers),changedPixels=diff.histogram()[255],outside=outside,bounds=changed,
            nearFeet=near,feet=feet,parts=sha(a/'parts.png'),ground=sha(a/'ground.png'),local=near and outside==0)
def inspect(home,dirs,original):
    assert manifests(home)==original and len(original)==4
    images={}
    for d in dirs:
        guide=read(d/'placement.json').get('guide',{})
        req=recipe(d)['rehearse']
        valid=(guide.get('landing')==baseline['landing'] and guide.get('tick')==149 and
               guide.get('revision')==baseline['source'] and req.get('decision')==decision)
        images[d.name]={'sha256':sha(d/'painting.png'),'verified':valid,'layers':len(req['painting'].get('layers',[]))}
    pairs=[p for a,b in itertools.permutations(dirs,2) if (p:=check_pair(a,b))]
    for p in pairs:p['verified']=all(images[p[k]]['verified'] for k in ['on','off'])
    return dict(manifestsPreserved=len(original),images=images,pairs=pairs)
def audit(work,replay):
    original=read(work/'original.json')
    results={}
    for seat,outputs in read(replay/'replay.json').items():
        if seat in ['55','56']:continue
        result=inspect(replay,[replay/'art'/c['key'] for c in outputs],original)
        results[seat]={**result,'replayed':outputs}
    for seat,(_,port) in read(work/'config.json')['arms'].items():
        d=work/seat
        logs=read(d/'log.json')
        assert 0<len(logs)<=6
        args=[]
        for i,c in enumerate(logs):
            assert c['n']==i+1 and c['characters']<=12000
            argv=c.pop('argv')
            args.append(argv)
            msg=json.loads(argv[-1]) if argv[-1].startswith('{') else {}
            c['tool']=msg.get('tool',argv[2] if len(argv)>2 else argv[1])
            request=msg.get('args',msg)
            if 'rehearse' in request:c['study']=request['rehearse']['study']
            reply=(d/f"reply{i+1}.txt").read_text()
            if c['exit']:c['error']=reply.splitlines()[0][:260]
            if c.get('study')=='painting' and not c['exit']:
                # Large responses may end in the middle of the recipe.
                if '"preflight":' in reply:
                    c['preflight']=json.JSONDecoder().raw_decode(reply.split('"preflight":',1)[1].lstrip())[0]
                c['inherited']='"observation": "inherited"' in reply
        (work/(seat+'.json')).write_text(json.dumps(args,ensure_ascii=False,separators=(',',':'))+'\n')
        results[seat]={**inspect(d,sorted((d/'art').glob('painting_*')),original),'port':port,'operations':logs}
    return results
if __name__=='__main__':
    print(json.dumps(audit(Path(sys.argv[1]),Path(sys.argv[2])),indent=2))
