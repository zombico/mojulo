"""PCB 03. Standard library only. Graph counts use distinct directed endpoint pairs."""
from pathlib import Path
import json, hashlib, itertools
from collections import defaultdict, deque
root=Path(__file__).resolve().parent
def load(p):return json.loads((root/p).read_text())
def verify(manifest):
    for row in (root/manifest).read_text().splitlines():
        digest,p=row.split(maxsplit=1)
        assert hashlib.sha256((root/p).read_bytes()).hexdigest()==digest,p
def pairs(g):return {(e['from'],e['to']) for e in g['edges']}
def reach(adj,x):
    seen={x}
    q=[x]
    for a in q:
        for b in adj[a]-seen:seen.add(b);q.append(b)
    return seen
def stats(ids,arcs):
    f,r,u=[{i:set() for i in ids} for _ in range(3)]
    for a,b in arcs:
        f[a].add(b);r[b].add(a);u[a].add(b);u[b].add(a)
    weak=set(tuple(sorted(reach(u,x))) for x in ids)
    groups=sorted({tuple(sorted(reach(f,x)&reach(r,x))) for x in ids},key=lambda a:(-len(a),a))
    return dict(n=len(ids),links=len(arcs),pieces=len(weak),largest=len(groups[0]),percent=round(100*len(groups[0])/len(ids),1),cycles=[c for c in groups if len(c)>1 or (c[0],c[0]) in arcs])
def ids(g):return {n['id'] for n in g['nodes']}
def native(g):
    assert len(ids(g))==len(g['nodes'])
    for item in g['nodes']+g['edges']:
        assert all((root.parent.parent / p).is_file() for p in item['evidence'])
        assert item['status'] in ['proposed','observed','inferred']
    s=stats(ids(g),pairs(g))
    s['withoutProposals']=stats(ids(g),{(e['from'],e['to']) for e in g['edges'] if e['status']!='proposed'})
    return s
def cited(g):
    return {p.removeprefix('./') for item in g['nodes']+g['edges'] for p in item['evidence'] if not p.removeprefix('./').startswith('docs/4.0/')}
def delta(g,h):
    def diff(k,key):
        def index(board):
            out=defaultdict(list)
            for x in board[k]:out[key(x)].append(x)
            return out
        a,b=index(g),index(h)
        return dict(added=sorted(b.keys()-a.keys()),removed=sorted(a.keys()-b.keys()),edited=sorted(i for i in a.keys()&b.keys() if a[i]!=b[i]))
    return dict(nodes=diff('nodes',lambda x:x['id']),edges=diff('edges',lambda x:(x['from'],x['to'])))
def combine(gs,m):
    rename={b:'e-'+a for a,b,*_ in m}
    assert len(rename)==len(set(rename.values()))==len(m)
    assert set(rename)<=ids(gs[1]) and {a for a,*_ in m}<=ids(gs[0])
    nodes=defaultdict(dict);edges=defaultdict(list)
    for k,g in enumerate(gs):
        def key(i):return rename.get(i,'s-'+i) if k else 'e-'+i
        for n in g['nodes']:nodes[key(n['id'])][k]=n
        for e in g['edges']:edges[key(e['from']),key(e['to'])].append(dict(e,layer=k))
    return nodes,edges
def overlay(gs,m):
    ns,es=combine(gs,m)
    s=stats(ns,set(es))
    s['matched']=len(m)
    s['shared']=sorted(ab for ab,v in es.items() if len({e['layer'] for e in v})==2)
    return s
def read(pair,r):
    base=['../pcb-01','../pcb-02'][r] if pair=='history' else pair+'/'+['first','second'][r]
    return [load(base+'/'+s+'/board.json') for s in ['earth','sky']]
def align(pair,r):
    if pair=='history':return load('../pcb-0'+str(r+1)+'/alignment.json')['matches']
    return load(pair+'/'+['first','second'][r]+'.json')
def measure(pair):
    first=read(pair,0);rows=[]
    for r in [0,1]:
        gs=read(pair,r);a,b=map(cited,gs)
        m=align(pair,r)
        fixed=[m for m in align(pair,0) if m[0] in ids(gs[0]) and m[1] in ids(gs[1])]
        rows.append(dict(native=list(map(native,gs)),sharedPaths=sorted(a&b),allPaths=len(a|b),
            jaccard=round(len(a&b)/max(1,len(a|b)),4),overlay=overlay(gs,m),
            strict=overlay(gs,[x for x in m if x[3]=='strong']),fixed=overlay(gs,fixed)))
    return dict(rounds=rows,delta=[delta(g,h) for g,h in zip(first,gs)])
names=['history','repeat','theatre']
if __name__=='__main__':
    verify('protocol.sha256');verify('frozen.sha256')
    output={p:measure(p) for p in names}
    for p,results in output.items():
        for row in results['rounds']:
            print(p,[(n['n'],n['links'],n['pieces'],n['percent'],n['withoutProposals']['percent']) for n in row['native']],len(row['sharedPaths']),row['allPaths'],row['jaccard'],[(row[k]['matched'],len(row[k]['shared']),row[k]['pieces'],row[k]['largest']) for k in ['overlay','strict','fixed']])
        for d in results['delta']:print([[len(v) for v in q.values()] for q in d.values()])
    (root/'results.json').write_text(json.dumps(output,indent=2)+'\n')
