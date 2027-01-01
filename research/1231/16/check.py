"""Verify the ten original assignments. Count each creator at most once per column."""
from pathlib import Path
from collections import Counter
import hashlib,json,sys
here=Path(__file__).resolve().parent
prior=here.parents[1]/'1228f'/'craft'
slots=[str(i) for i in range(1,11)]
def read(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def tally(visits,notes,brief=None):
    selected=[n for n in slots if not brief or visits[n]['brief']==brief]
    return [sum(any(key in c for c in visits[n]['calls']) for n in selected) for key in ['page','image']]+[
        sum(notes.get(n,{}).get('visible',False) for n in selected)]
def check(root=None):
    evidence=read(here/'results.json')
    visits=evidence['visits']
    notes=read(here/'review.json')
    first=read(prior/'results.json')
    previous=read(here.parent/'08/results.json')
    old_notes=read(here.parent/'08/review.json')
    assert tally(first,{})==[5,2,0]
    assert not any(sum('image' in c for c in first[n]['calls'])>1 for n in slots)
    assert tally(previous['visits'],old_notes)==[6,4,3]
    assert evidence['adapter']==previous['adapter']==sha(prior.parent/'loop/visit.py')
    assert evidence['briefs']==previous['briefs']==sha(prior/'briefs.json')
    assert evidence['observationModule']==previous['observationModule']
    assert set(visits)==set(slots)==set(notes)
    for n,v in visits.items():
        assert v['brief']==first[n]['brief']
        assert v['surface']==first[n]['surface']==('CLI' if int(n)%2 else 'MCP')
        calls=v['calls']
        assert 1<=len(calls)<=6
        assert v['frames']==[i for i,c in enumerate(calls,1) if 'image' in c]
        for i,c in enumerate(calls,1):
            assert isinstance(c['exit'],int)
            assert c['observed']==('image' in c)
            if 'outside' in c:assert c['exit']==124 and 'page' not in c and not c['observed']
            if c['observed']:
                assert c['exit']==0 and c['ref'] and c['observation']['captured']
                assert c['observation']['sha256']==c['page']
            if root:
                folder=root/'logs'/n
                original=read(folder/'calls.json')[i-1]
                assert original['exit']==c['exit']
                assert hashlib.sha256(json.dumps(original['argv']).encode()).hexdigest()==c['requestSHA']
                if 'image' in c:
                    from PIL import Image,ImageChops
                    with Image.open(folder/f'frame-{i}.png') as im:
                        r,g,b=im.convert('RGB').split()
                        assert sum(ImageChops.darker(ImageChops.darker(r,g),b).histogram()[230:])==c['allChannelsAtLeast230']
                if 'outside' in c:
                    for filename,digest in c['outside'].items():
                        assert sha(root/'outside'/f'{n}-{i}'/filename)==digest
                for key,base,ext in [('page','page','html'),('recipe','recipe','json'),('image','frame','png')]:
                    if key in c:assert c[key]==sha(folder/f'{base}-{i}.{ext}')
                assert c['replySHA']==sha(folder/f'reply-{i}')
        assert notes[n]['verdict'] and notes[n]['evidence']
        assert not notes[n]['visible'] or v['pairs']
        for pair in v['pairs']:
            a,b=pair['from'],pair['to']
            assert a in v['frames'] and b in v['frames'] and pair['edits']
            old,new=calls[a-1],calls[b-1]
            assert old['ref']==new['ref']==pair['ref']
            assert all(old[k]!=new[k] for k in ['recipe','page'])
            for i in pair['edits']:
                e=calls[i-1]
                assert a<i<b and e['tool'] in ('update_sketch','update_character')
                assert e.get('ref')==pair['ref'] and e['exit']==0 and e['ok'] and 'error' not in e
            if notes[n]['visible']:
                assert old['image']!=new['image']
                assert 0<pair['over12']<=pair['pixels'] and 12<pair['max']<=255
    if root:
        import subprocess
        actual=json.loads(subprocess.check_output(['node',str(here/'fit.mjs'),str(root)]))
        assert actual==read(here/'fit.json')
        assert read(root/'observations.json')==evidence
        assert sha(root/'visit.py')==evidence['adapter']
    portraits=[visits[n] for n in ('2','5','8','9')]
    assert [len(v['saved']) for v in portraits]==[2,0,3,1]
    builds=[c for v in portraits for c in v['calls'] if c['tool']=='create_character']
    assert len(builds)==10 and all(c['exit']==124 and not c.get('ref') for c in builds)
    assert all(s['held']=='sword' for v in portraits for s in v['saved'])
    for v in portraits:
        assert v['guide']==dict(plate='leela',seed=287,age=36,hair='bob',emote='listening')
        assert v['guide'].items()<=v['firstChoice'].items()
    assert visits['5']['calls'][-1]['listed']==[]
    assert visits['9']['calls'][-1]['listed']==[visits['9']['saved'][0]['ref']]
    for n,i,j in [('3',4,5),('3',6,5),('6',5,6)]:
        c=visits[n]['calls'][i-1]
        delivered=visits[n]['calls'][j-1]
        assert c['outside']=={'world.html':delivered['page']}
        assert c['observe'] and not delivered['observe']
        span=c['fileTime']
        assert span['bytes']==delivered['bytes']
        assert abs(span['untilWriteMs']+span['afterWriteMs']-c['ms'])<=1
        assert {'flowing','ripples','breeze'}<=set(delivered['translation']['unread'])
    assert [c['allChannelsAtLeast230'] for c in visits['7']['calls'] if 'image' in c]==[4,468014]
    recovery=read(here/'recovery.json')
    saved=visits['2']['saved'][0]
    assert recovery['operatorOnly'] and recovery['manifest']==saved['manifest']
    assert recovery['args']['ref']==saved['ref'] and saved['outfit']=='mage'
    assert not recovery['args']['observe']
    if root:
        assert sha(root/'operator/2/portrait.html')==recovery['page']
        assert read(root/'operator/2/recovery.json')==recovery
    audit=read(here/'audit.json')
    for k,v in audit.items():
        if k=='portrait':expected=recovery['page']
        else:
            n,i=k.split('-')
            expected=visits[n]['calls'][int(i)-1]['page']
        assert v['page']==expected and v['operatorOnly'] and 'open' in v['frames']
        assert not v['requests'] and not v['errors']
        if root:
            assert read(root/'operator'/k/'audit.json')==v
            for name,digest in v['frames'].items():
                assert sha(root/'operator'/k/(name+'.png'))==digest
    if root:
        with Image.open(root/'operator/7-6/open.png') as im:
            r,g,b=im.convert('RGB').split()
            assert sum(ImageChops.darker(ImageChops.darker(r,g),b).histogram()[230:])==208328
    fits=read(here/'fit.json')
    assert set(fits)=={f'{n}-{i}' for n,v in visits.items() if v['brief']=='workshop'
                       for i,c in enumerate(v['calls'],1) if 'recipe' in c}
    for k in ['1-5','4-4','7-4','10-4']:
        assert {'wall','bounds-overlap'}<={x['code'] for x in fits[k]['findings']}
    for k in ['4-6','10-6']:
        assert fits[k]['status']=='unknown' and fits[k]['withoutRoomDress']=='reviewed'
    flat=[c for v in visits.values() for c in v['calls']]
    assert len(flat)==59 and sum(q['exit']==124 for q in flat)==13
    assert sum(q['ms'] for q in flat)==2718644
    assert sum(q['ms'] for q in flat if q['exit']==124)==2049535
    assert tally(visits,notes)==[6,4,3]
    for brief in [None,'workshop','portrait','river']:
        print(brief or 'Total',tally(visits,notes,brief))
    print('Exit codes',Counter(c['exit'] for v in visits.values() for c in v['calls']))
if __name__=='__main__':check(Path(sys.argv[1]) if len(sys.argv)>1 else None)
