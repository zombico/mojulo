"""Bellwater discovery. Expose observations, never the 4I membership or rankings."""
import sys,json,random,itertools,base64
from pathlib import Path
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src.parent/'world-alpha4i'))
from world import timeline,sites,local
from experiment import truth
events=timeline()
ids='KQDJXWHLCRBNVSP'
names=dict(zip('TFVG',('trade','festival','vigil','guide')))
def ticket(i,t,offer=None,**override):
    facts=events[t]['facts'].copy()
    if offer is not None:
        facts.update({key:a in offer for a,key in names.items()})
        facts.update(fog=False,privacy='clear',tower='clear',pierQuiet=False)
        facts.update({'feed:'+v:True for v in ('cut','span','market')})
    facts.update(override)
    name,x,y,possible,kind=sites[i]
    ask=''.join(sorted(a for a in possible if facts[names[a]]))
    row=dict(site=ids[i],time=t,requests=ask,fog=facts['fog'],privacy=facts['privacy'],
        signal=facts['tower'],pier_notice=facts['pierQuiet'],online=facts['feed:'+('market','span','cut')[i//5]])
    rule=local(i,facts.__getitem__)
    return row,rule['scope'],''.join(sorted(rule['eligible'])),rule['floor']
def answer(case,orders=truth):
    row,key,e,floor=case
    return dict(**row,allowed=e,choice=min(e,key=orders[key].index) if e else '-',path=floor)
def archive():
    return [ticket(i,t) for t,s in enumerate(events) for i in range(s['limit'])]
def teaching():
    # Independent setup boards with controlled offers, including contrasting local restrictions.
    return [ticket(*x) for x in [(0,1,'FT'),(1,13,'FT'),(6,5,'FG'),(8,14,'FV'),(10,9,'TV'),(12,19,'FG'),(10,24,'TV'),
             (2,4,'FTV'),(11,10,'FV'),(13,24,'FV'),(5,10,'TG'),(14,15,'GV')]]+[
        ticket(0,5,'FTV',**{'feed:market':False}),ticket(4,4,'GV',fog=True),
        ticket(9,11,'TG',fog=True),ticket(14,23,'FV',pierQuiet=True),
        ticket(7,9,'FG',tower='active'),ticket(7,4,'FG',tower='clear'),
        ticket(10,10,'FT',privacy='confirmation'),ticket(12,14,'FG',privacy='active'),
        ticket(3,6,'FT',privacy='active'),ticket(14,24,'FV',privacy='clear')]
def pool():
    examples=[]
    for t in (9,12,19,24):
        for i,s in enumerate(sites):
            for a,b in itertools.combinations(sorted(s[3]),2):
                examples.append(ticket(i,t,a+b))
    random.Random(98).shuffle(examples)
    return examples
def stress():
    # Intervention boards. Previous temporal patterns no longer determine local gates.
    rng=random.Random(411)
    return [ticket(i,t,offer=sites[i][3],fog=rng.choice([False,True]),
        privacy=rng.choice(['clear','expired','confirmation','unknown']),
        tower=rng.choice(['clear','active','confirmation']),pierQuiet=rng.choice([False,True]))
        for t in [9,10,13,16,18,20,21,23,24,27] for i in range(15)]
def directory():
    return {ids[i]:dict(name=name,x=x,y=y,plaque=kind or 'plain') for i,(name,x,y,_,kind) in sorted(enumerate(sites),key=lambda x:ids[x[0]])}
def prepare(dest,html):
    dest.mkdir(exist_ok=True)
    public=dict(places=directory(),examples=[answer(x) for x in teaching()],questions=[x[0] for x in pool()])
    (dest/'packet.json').write_text(json.dumps(public,indent=1))
    (dest/'brief.md').write_text((src/'brief.md').read_text())
    d=json.JSONDecoder().raw_decode(html.read_text().split('const data=')[1])[0]
    if 'images' in d:d=dict(pool=d['images'],events=[dict(image=d['moments'][0]['img'])])
    (dest/'town.webp').write_bytes(base64.b64decode(d['pool'][d['events'][0]['image']].split(',')[1]))
if __name__=='__main__':prepare(Path(sys.argv[1]),Path(sys.argv[2]))
