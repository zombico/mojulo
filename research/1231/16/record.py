"""Post-visit accounting for 16. Keep the historical collector and adapter unchanged."""
import json, sqlite3, sys, hashlib, subprocess
from pathlib import Path
from PIL import Image, ImageChops
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
def read(f):return json.loads(f.read_text())
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def sketches(n,clock):
    db_path=root/'homes'/str(n)/'state'/'data'/'mojulo-lite.db'
    if not db_path.is_file():return None
    db=sqlite3.connect(db_path.as_uri()+'?mode=ro',uri=True)
    try:
        results=[]
        for ref,kind,created,doc in db.execute(
            "SELECT ref, json_extract(manifest_json,'$.kind'),created_at,manifest_json FROM sketches ORDER BY id"):
            match=[(int(k.split('-')[1]),int(created-x['start'])) for k,x in clock.items() if k.startswith(n+'-')
                   and x.get('start',created+3)-1<=created<=x.get('end',created-3)]
            record=dict(ref=ref,kind=kind,manifest=hashlib.sha256(doc.encode()).hexdigest())
            if len(match)==1:record['duringCall'],record['approxSecond']=match[0]
            if kind=='layered':
                hero=json.loads(doc).get('hero',{})
                record['outfit']=hero.get('outfit',{}).get('style')
                record['held']=hero.get('gear',{}).get('right',{}).get('item')
            results.append(record)
        return results
    finally:db.close()
def record():
    subprocess.run([sys.executable,'-B',str(here.parent/'08/collect.py'),str(root)],check=True)
    data=read(root/'results.json')
    clock=read(root/'clock.json')
    for n,v in data['visits'].items():
        v['saved']=sketches(n,clock)
        if v['brief']=='portrait':
            guide=json.JSONDecoder().raw_decode((root/'logs'/n/'reply-2').read_text().lstrip())[0]
            example=json.JSONDecoder().raw_decode(guide['body'].split('and spec ',1)[1])[0]
            v['guide']={k:example['sandSurface'][k] for k in ('plate','seed','age','hair')}
            v['guide']['emote']=guide['body'].split('example "emote":"',1)[1].split('"')[0]
            args=read(root/'logs'/n/'calls.json')[3]['argv']
            data4=json.loads(args[-1])
            spec=data4.get('args',data4)['spec']
            v['firstChoice']={k:spec['sandSurface'][k] for k in ('plate','seed','age','hair')}
            v['firstChoice'].update(emote=spec.get('emote'),outfit=spec['outfit']['style'],tint=spec['sandSurface']['tint'])
        for i,row in enumerate(v['calls'],1):
            span=clock.get(f'{n}-{i}',{})
            row['ms']=span.get('ms')
            raw=root/'logs'/n/f'reply-{i}'
            row['replyBytes']=raw.stat().st_size
            row['replySHA']=sha(raw)
            assert row['exit'] is not None
            if row['tool']=='script recipes --list':
                row['listed']=[item['ref'] for item in read(raw)['recipes']]
            if 'image' in row:
                with Image.open(root/'logs'/n/f'frame-{i}.png') as im:
                    r,g,b=im.convert('RGB').split()
                    low=ImageChops.darker(ImageChops.darker(r,g),b)
                    row['allChannelsAtLeast230']=sum(low.histogram()[230:])
            if 'recipe' in row and v['brief']=='river':
                doc=read(root/'logs'/n/f'recipe-{i}.json')
                if 'brief' in doc:
                    row['translation']=dict(read=[a['word'] for a in doc['brief']['read']],unread=doc['brief']['unread'])
            if 'outside' in row:
                name,=row['outside']
                p=root/'outside'/f'{n}-{i}'/name
                stamp=p.stat().st_mtime
                assert span['start']<=stamp<=span['end']
                row['fileTime']={'bytes':p.stat().st_size,
                    'untilWriteMs':round(1000*(stamp-span['start'])),
                    'afterWriteMs':round(1000*(span['end']-stamp))}
    (root/'observations.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
if __name__=='__main__':record()
