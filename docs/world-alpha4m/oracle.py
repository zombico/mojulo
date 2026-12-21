"""Independent creator scorer and full reference for the synthetic fixture."""
from events import root,read
import sys
sys.path.insert(0,str(root.parent/'world-alpha4l'))
from desk import ticket,ids,answer,directory,history,archive,ref
import propagation

def compare(line,n):
    s,t,letters,*items=line.split()
    options=dict(x.split('=') for x in items)
    x=ticket(ids.index(s),int(t),letters,privacy=options.get('privacy','clear'),tower=options.get('signal','clear'),
             fog=bool(int(options.get('fog',0))),pierQuiet=bool(int(options.get('notice',0))))
    y=answer(x)
    return line+' => '+(y['allowed'] or '-')+' '+target(y,n)+' '+y['path']

def target(y,n):
    if n in (5,6) and y['site'] in 'WR' and 18<=y['time']<=24 and 'G' in y['allowed']:return 'G'
    if (3<=n<=7 or n==10) and y['site'] in 'WHLCR' and 'F' in y['allowed']:return 'F'
    return y['choice']

def reference(n,control=False):
    modified=[]
    for t,*_ in archive():
        s=t['site'];time=t['time']
        kw={}
        if s=='P' and 2<=n<=5 and 10<=time<=16:kw['privacy']='expired'
        if s in 'WHLCR' and 4<=n<=8 and 19<=time<=24:kw['fog']=True
        modified.append(ticket(ids.index(s),time,**kw))
    gold=list(map(answer,modified))
    truth=[[y['allowed'],y['path'],target(y,n)] for y in gold]
    cache=dict(places=directory(),history=history,tickets=ref.public(modified),outputs=[['','',''] for _ in modified])
    rules=read('../world-alpha4l/patch.json')
    if n:
        block=['active','confirmation','unknown'] if control else read('r1.json')['block']
        rules.append({'field':'privacy','sites':'P','from':0,'to':30,'block':block,'why':'review'})
    full=propagation.execute(cache,rules,'full')[0]
    for tick,sites,first,lo,hi in [(2,'WHLCR','F',0,30),(3,'WR','G',18,24)]:
        if not ((tick==2 and (3<=n<=7 or n==10)) or (tick==3 and n in (5,6))):continue
        r=dict(sites=sites,prefer=first) if control else read('r%d.json'%tick)
        for t,o in zip(cache['tickets'],full):
            if t['site'] in r['sites'] and lo<=t['time']<=hi and r['prefer'] in o[0]:o[2]=r['prefer']
    return full,truth
if __name__=='__main__':
    for q in sys.argv[2:]:print(compare(q,int(sys.argv[1])))
