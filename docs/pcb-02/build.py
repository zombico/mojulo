from analyze import *
import subprocess,math
def layout(nodes,edges):
    ids=list(nodes)
    dot=['graph G {graph [start=17,overlap=false,sep="+12",pack=28];node [shape=box,width=1.8,height=.62,fixedsize=true,label=""];']
    dot.extend('n%d;'%i for i in range(len(ids)))
    dot.extend('n%d -- n%d;'%tuple(sorted((ids.index(a),ids.index(b)))) for a,b in sorted({tuple(sorted(arc)) for arc in edges}))
    raw=subprocess.check_output(['neato','-Tplain'],input=('\n'.join(dot)+'}').encode()).decode()
    pts={}
    for l in raw.splitlines():
        s=l.split()
        if s[0]=='node':pts[ids[int(s[1][1:])]]=[float(s[2]),-float(s[3])]
    # Keep all relative positions along each axis, scale to a wide inspection frame.
    xy=list(pts.values())
    def norm(axis):
        v=[p[axis] for p in xy]
        return [(x-min(v))/(max(v)-min(v) or 1) for x in v]
    units=list(zip(norm(0),norm(1)))
    # Compress slack and spread colliding labels with equal displacements.
    w,h=(1020,630) if len(nodes)>25 else (900,510)
    anchor=[[x*w,y*h] for x,y in units]
    pts=[v.copy() for v in anchor]
    for tick in range(800):
        for k,p in enumerate(pts):
            for d,limit in enumerate([w,h]):
                if tick<600:
                    p[d]+=.012*(anchor[k][d]-p[d])
                    p[d]=min(limit,max(0,p[d]))
        for a,b in itertools.combinations(pts,2):
            gaps=[size-abs(a[d]-b[d]) for d,size in enumerate([150,64])]
            if min(gaps)<=0:continue
            d=0 if gaps[0]<gaps[1]*1.25 else 1
            delta=math.copysign(.51*gaps[d],b[d]-a[d])
            a[d]-=delta;b[d]+=delta
    left=min(x for x,y in pts);top=min(y for x,y in pts)
    return {i:[round(85+x-left),round(40+y-top)] for i,(x,y) in zip(ids,pts)}
def model(boards,which,mapping):
    rename={b:'e-'+a for a,b,*_ in mapping} if len(which)==2 else {}
    def key(k,i):return rename.get(i,'s-'+i) if k==1 else 'e-'+i
    nodes={};edges=defaultdict(list)
    for k in which:
        for n in boards[k]['nodes']:nodes.setdefault(key(k,n['id']),{})[layers[k]]=n
        for e in boards[k]['edges']:edges[key(k,e['from']),key(k,e['to'])].append(dict(e,layer=layers[k]))
    return dict(nodes=nodes,edges=[[a,b,v] for (a,b),v in edges.items()])
def build(boards,mapping,notes,summary):
    models=[model(boards,k,mapping) for k in ([0,1],[0],[1])]
    return dict(models=models,stats=summary,align=dict(matches=mapping,intro=notes))
sets=[build(prior,old,load('../pcb-01/alignment.json')['intro'],load('../pcb-01/results.json')),
      build(graphs,matches,align['intro'],result)]
for left,right in zip(*[s['models'] for s in sets]):
    nodes={**left['nodes'],**right['nodes']}
    edges={(a,b) for a,b,v in left['edges']+right['edges']}
    points=layout(nodes,edges)
    for m,other in [(left,right),(right,left)]:
        m['points']=points
        m['unique']=sorted(m['nodes'].keys()-other['nodes'].keys())
        arcs={(a,b) for a,b,*_ in other['edges']}
        for edge in m['edges']:edge.append(tuple(edge[:2]) not in arcs)
html=(root/'template.html').read_text().replace('__BOARD__',json.dumps(sets,ensure_ascii=False).replace('</','<\\/'))
(root/'PCB-02.html').write_text(html)
