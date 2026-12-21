"""A local input reader and a district-scoped partial ordering."""
import itertools
from world import local
orders=[''.join(p) for p in itertools.permutations('TFVG')]
def scope_of(name,mode):
    if mode=='global':return '*'
    if mode=='district':return name.split('.')[0]
    return name

def feasible(pairs):
    return [p for p in orders if all(p.index(a)<p.index(b) for a,b in pairs)]

def choices(eligible,rankings):
    return ''.join(sorted({next(x for x in p if x in eligible) for p in rankings})) if eligible else ''

def frontier(eligible,pairs):
    # Winner candidates are eligible labels with no eligible ancestor.
    wins={a:set() for a in 'TFVG'}
    for a,b in pairs:wins[a].add(b)
    for k in wins:
        for x in wins:
            if k in wins[x]:wins[x].update(wins[k])
    if any(x in wins[x] for x in wins):raise ValueError('conflicting preference')
    return ''.join(sorted(x for x in eligible if all(x not in wins[y] for y in eligible)))

def questions(rows,known):
    candidates={}
    for i,r in enumerate(rows):
        for pair in itertools.combinations(r['options'],2):
            candidates.setdefault((r['key'],pair),i)
    scored=[]
    for (key,(a,b)),i in candidates.items():
        affected=[r for r in rows if r['key']==key and len(r['options'])>1]
        gains=[]
        for reply in ((a,b),(b,a)):
            ranks=feasible(known.get(key,[])+[reply])
            assert ranks
            gains.append(sum(len(choices(r['eligible'],ranks))==1 for r in affected))
        scored.append(dict(key=key,pair=a+b,site=i,worst=min(gains),best=max(gains)))
    return sorted(scored,key=lambda q:(-q['worst'],-q['best'],q['site'],q['pair']))

class Desk:
    def __init__(self,mode='reach'):
        self.mode=mode
        self.known={}
        self.deps={}
        self.cache={}
        self.scores={}
        self.visits=0
        self.ranks=0

    def inspect(self,s):
        rows=[]
        for i in range(s['limit']):
            if i not in self.deps or any(s['facts'][k]!=v for k,v in self.deps[i].items()):
                reads={}
                def get(k):
                    reads[k]=s['facts'][k]
                    return reads[k]
                self.cache[i]=local(i,get)
                self.deps[i]=reads
                self.visits+=1
            r=self.cache[i]
            key=scope_of(r['scope'],self.mode)
            pairs=self.known.get(key,[])
            signature=(key,r['eligible'],tuple(pairs) if len(r['eligible'])>1 else ())
            if i not in self.scores or self.scores[i][0]!=signature:
                self.scores[i]=(signature,frontier(r['eligible'],pairs))
                self.ranks+=1
            rows.append(dict(**r,key=key,options=self.scores[i][1]))
        return rows

    def respond(self,q,preferred):
        if preferred not in q['pair']:raise ValueError('invalid response')
        edge=(preferred,q['pair'].replace(preferred,''))
        prior=self.known.get(q['key'],[])
        if not feasible(prior+[edge]):raise ValueError('contradictory response')
        self.known[q['key']]=prior+[edge]
