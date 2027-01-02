"""Check independent project snapshots, recipe pairs and measured positions."""
import json,sys,sqlite3,hashlib,copy
from costs import cost,translate
from pathlib import Path
from PIL import Image,ImageChops
here=Path(__file__).resolve().parent
work=Path(sys.argv[1])
config=json.loads((work/'config.json').read_text())
baseline=json.loads((here.parent/'prime-03/visit.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text())
def records(db):
    with sqlite3.connect('file:'+str(db)+'?mode=ro',uri=True) as conn:
        return {r:hashlib.sha256(m.encode()).hexdigest() for r,m in conn.execute('SELECT ref,manifest_json FROM sketches')}
def pair(a,b):
    x,y=read(a/'recipe.json'),read(b/'recipe.json')
    if not (a/'parts.png').exists() or not (b/'parts.png').exists():return
    for i,layer in enumerate(x['rehearse']['painting'].get('layers',[])):
        if layer.get('opacity',1)<=0:continue
        rev=copy.deepcopy(x)
        rev['rehearse']['painting']['layers'][i]['opacity']=0
        if rev!=y:continue
        for f in ['parts.png','ground.png']:
            if sha(a/f)!=sha(b/f):return
        original=Image.open(a/'painting.png').convert('RGB')
        hidden=Image.open(b/'painting.png').convert('RGB')
        delta=ImageChops.difference(original,hidden)
        if not delta.getbbox():return
        # With finish disabled the studio omits the redundant flat file.
        filename='flat.png' if (a/'flat.png').exists() else 'painting.png'
        if filename=='painting.png':assert not x['rehearse']['painting'].get('finish')
        flat=ImageChops.difference(*(Image.open(d/filename).convert('RGB') for d in (a,b)))
        feet=read(a/'placement.json')['guide']['feet']
        fx,fy=map(round,feet)
        changed=sum(any(flat.getpixel((i,j))) for i in range(flat.width) for j in range(flat.height))
        assert changed and flat.crop((fx-2,fy-2,fx+3,fy+3)).getbbox()
        return dict(accent=layer['id'],bounds=delta.getbbox(),feet=feet,
            flatChangedPixels=changed,flatBounds=flat.getbbox(),withinTwoPixels=True,
            changedPixels=sum(any(delta.getpixel((i,j))) for i in range(delta.width) for j in range(delta.height)),
            marked=a.name,hidden=b.name,parts=sha(a/'parts.png'),ground=sha(a/'ground.png'))
def verify():
    result={}
    for slot,(arm,port) in config['arms'].items():
        if slot in ('16','47'):continue
        d=work/slot
        logs=read(d/'log.json')
        assert 0<len(logs)<=6 and all('exit' in c for c in logs)
        saved=records(d/'game.sqlite')
        assert len(saved)==4 and saved==read(work/'original.json')
        shots={}
        requests=[]
        def archive(data):
            if data not in requests:requests.append(data)
            return requests.index(data)

        for c in logs:
            assert c['characters']<=12000
            argv=c.pop('argv')
            c['request']=archive(argv)
            if port=='CLI':
                c['operation']=' '.join(argv[1:3])
            else:
                m=json.loads(argv[-1])
                c['operation']=m.get('tool',argv[1])
            if argv[-1].startswith('{'):
                req=json.loads(argv[-1])
                params=req.get('args',req)
                if isinstance(params,dict) and 'rehearse' in params:
                    study=params['rehearse']
                    c['operation']+=' / '+study.get('study','?')
                    if 'painting' in study:
                        paint=study['painting']
                        if 'parts' in paint:c['estimateAfterTranslation']=cost(translate(paint))
                        else:c['cost']=cost(paint)
            if c['exit']: c['error']=(d/f"reply{c['n']}.txt").read_text().splitlines()[0][:220]
            text=(d/f"reply{c['n']}.txt").read_text()
            try:reply=json.loads(text)
            except ValueError:
                # Large design replies are clipped at 12,000 characters. Files
                # named near the top can still be verified against the ledger.
                import re
                found=re.search(r'/(painting_[a-f0-9]{24})/painting.png',text)
                if found:c['image']=found.group(1)
                continue
            if isinstance(reply,dict) and reply.get('study')=='painting' and reply.get('ok'):
                c['observation']=reply.get('observation')
                if c['observation']=='inherited':
                    c['landing']=reply['report']['guide']['landing']
                    assert c['landing']==baseline['landing']
                c['image']=Path(reply['path']).parent.name
        dirs=sorted((d/'art').glob('painting_*'))
        for p in dirs:
            guide=read(p/'placement.json').get('guide')
            recipe=read(p/'recipe.json')
            accurate=bool(guide and guide.get('tick')==149 and guide.get('position')==[0,7.1445,0]
                          and guide.get('revision')==baseline['source'] and guide.get('pilot')=='hero'
                          and recipe['rehearse'].get('decision')==read(d/'decision.json')['recipe']['rehearse']['decision'])
            shots[p.name]=dict(sha256=sha(p/'painting.png'),timeVerified=accurate,
                feet=guide.get('feet') if guide else None,parts=len(recipe['rehearse']['painting'].get('layers',[])))
        pairs=[q for a in dirs for b in dirs if a!=b and (q:=pair(a,b))]
        control=None
        if (work/('control'+slot)/'result.json').exists():
            folder=work/('control'+slot)
            control=read(folder/'result.json')
            a,b=[folder/'art'/control[k] for k in ('on','off')]
            control['pair']=pair(a,b)
            assert control['pair'] and control['pair']['accent']==control['accent']
            guide=read(a/'placement.json')['guide']
            assert (guide['tick'],guide['position'],guide['revision'])==(149,[0,7.1445,0],baseline['source'])
            assert read(a/'recipe.json')['rehearse']['decision']==read(d/'decision.json')['recipe']['rehearse']['decision']
            assert records(folder/'game.sqlite')==saved
            assert control['original']['marks']==control['scaled']['marks']
            control['sha256']=[sha(f/'painting.png') for f in [a,b]]
        if len(sys.argv)>2:
            Path(sys.argv[2],slot+'.json').write_text(json.dumps(requests,ensure_ascii=False,separators=(',',':'))+'\n')
        result[slot]=dict(arm=arm,port=port,unscoredControl=control,operations=logs,unchanged=len(saved),
            paintings=shots,pairs=pairs,replyCharacters=sum(c['characters'] for c in logs),
            handoffCharacters=len((d/'decision.json').read_text())+len((d/'review.html').read_text()))
    return result
if __name__=='__main__':print(json.dumps(verify(),indent=2))
