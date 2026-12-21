from pathlib import Path
import json, hashlib, itertools
from collections import defaultdict, deque
root=Path(__file__).resolve().parent
layers=['earth','sky']
def load(p):return json.loads((root/p).read_text())
def pairs(g):return {(e['from'],e['to']) for e in g['edges']}
def reach(adj,x):
    paths={x:[x]}
    q=deque([x])
    while q:
        a=q.popleft()
        for b in sorted(adj[a]):
            if b not in paths:paths[b]=paths[a]+[b];q.append(b)
    return paths
def stats(g):
    ids=[n['id'] for n in g['nodes']]
    assert len(set(ids))==len(ids)
    f,r,u=[{i:set() for i in ids} for _ in range(3)]
    for a,b in pairs(g):
        f[a].add(b);r[b].add(a);u[a].add(b);u[b].add(a)
    paths={i:reach(f,i) for i in ids}
    weak={tuple(sorted(reach(u,i))) for i in ids}
    strong={tuple(sorted(j for j in paths[i] if i in paths[j])) for i in ids}
    return dict(nodes=len(ids),edges=len(g['edges']),pairs=len(pairs(g)),weak=len(weak),strong=len(strong),
        cycles=sorted([c for c in strong if len(c)>1 or (c[0],c[0]) in pairs(g)]),
        branches=sum(len(a)>1 for a in f.values()),joins=sum(len(a)>1 for a in r.values()),
        degree=sorted([(len(u[i]),i) for i in ids],reverse=True)[:5]),paths
def compare(mapping):
    m={a:b for a,b,*_ in mapping}
    assert len(m)==len(set(m.values()))==len(mapping)
    assert set(m)<=paths[0].keys() and set(m.values())<=paths[1].keys()
    both=[];rev=[];longer=[[],[]];possible=[0,0]
    for a,b in itertools.permutations(sorted(m),2):
        arcs=[(a,b),(m[a],m[b])]
        direct=[arc in pairs(g) for arc,g in zip(arcs,graphs)]
        if all(direct):both.append(arcs)
        for i in range(2):
            if direct[i]:
                possible[i]+=1
                c,d=arcs[1-i]
                if not direct[1-i] and d in paths[1-i][c]:longer[i].append([arcs[i],paths[1-i][c][d]])
        if direct[0] and arcs[1][::-1] in pairs(graphs[1]):rev.append(arcs)
    return dict(aligned=len(m),comparable=possible,direct=both,reverse=rev,via=longer)
for line in (root/'frozen.sha256').read_text().splitlines():
    dig,p=line.split()
    assert hashlib.sha256((root/p).read_bytes()).hexdigest()==dig,p
graphs=[load(s+'/board.json') for s in layers]
summaries,paths=zip(*(stats(g) for g in graphs))
align=load('alignment.json')
matches=align['matches']
result=dict(zip(layers,summaries))
result['aligned']=compare(matches)
result['strict']=compare([m for m in matches if m[3]=='strong'])
result['leaveOneOut']={m[0]:len(compare([n for n in matches if n!=m])['direct']) for m in matches}

def union(mapping):
    aliases={b:'e-'+a for a,b,*_ in mapping}
    edges=set()
    for i,g in enumerate(graphs):
        def key(n):return 'e-'+n if not i else aliases.get(n,'s-'+n)
        for a,b in pairs(g):edges.add((key(a),key(b)))
    ids=sorted({'e-'+n['id'] for n in graphs[0]['nodes']} | {aliases.get(n['id'],'s-'+n['id']) for n in graphs[1]['nodes']})
    graph=dict(nodes=[dict(id=i) for i in ids],edges=[{'from':a,'to':b} for a,b in sorted(edges)])
    summary=stats(graph)[0]
    cuts={}
    for removed in ids:
        adj={i:set() for i in ids if i!=removed}
        for a,b in edges:
            if removed not in (a,b):adj[a].add(b);adj[b].add(a)
        groups={tuple(sorted(reach(adj,i))) for i in adj}
        if len(groups)>summary['weak']:cuts[removed]=sorted(map(len,groups))
    summary['cutVertices']=cuts
    return summary
prior=[load('../pcb-01/'+s+'/board.json') for s in layers]
old=load('../pcb-01/alignment.json')['matches']
fixed=[m for m in old if m[0] in paths[0] and m[1] in paths[1]]
def delta(g,h):
    def diff(k,key):
        a,b=[{key(x):x for x in board[k]} for board in (g,h)]
        return dict(added=sorted(b.keys()-a.keys()),removed=sorted(a.keys()-b.keys()),
                    edited=sorted(i for i in a.keys()&b.keys() if a[i]!=b[i]))
    return dict(nodes=diff('nodes',lambda x:x['id']),edges=diff('edges',lambda x:(x['from'],x['to'])))
for name,g,h in zip(layers,prior,graphs):
    result[name]['delta']=delta(g,h)
    for entry in h['nodes']+h['edges']:
        assert entry['status'] in {'proposed','observed','inferred'}
        for path in entry['evidence']:
            assert (root.parent.parent/path).is_file() or (root/name/path).is_file(),path
result['fixed']=compare(fixed)
result['fixedOverlay']=union(fixed)
result['overlay']=union(matches)
result['strictOverlay']=union([m for m in matches if m[3]=='strong'])
result['leaveOneOutComponents']={m[0]:union([n for n in matches if n!=m])['weak'] for m in matches}
result['strictLeaveOneOutComponents']={m[0]:union([n for n in matches if n!=m and n[3]=='strong'])['weak'] for m in matches if m[3]=='strong'}
result['withoutSelection']=union([m for m in matches if m[0]!='selection'])
if __name__=='__main__':
    (root/'results.json').write_text(json.dumps(result,indent=2)+'\n')
    for k in ['fixed','strict','aligned']:
        print(k,result[k]['aligned'],result[k]['direct'])
    for k in ['earth','sky','fixedOverlay','strictOverlay','overlay','withoutSelection']:
        s=result[k]
        print(k,s['nodes'],s['pairs'],s['weak'],list(map(len,s['cycles'])),s.get('cutVertices'))
