from analyze import *
import math,subprocess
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
def build(pair):
    summary=measure(pair)
    sets=[]
    for r in [0,1]:
        boards=read(pair,r)
        matches=align(pair,r)
        models=[]
        for which in [[0,1],[0],[1]]:
            blank=dict(nodes=[],edges=[])
            ns,es=combine([g if i in which else blank for i,g in enumerate(boards)],matches if len(which)==2 else [])
            nodes={k:{layers[i]:v for i,v in vv.items()} for k,vv in ns.items()}
            arcs=[[a,b,[dict(e,layer=layers[e['layer']]) for e in vv]] for (a,b),vv in es.items()]
            models.append(dict(nodes=nodes,edges=arcs))
        row=summary['rounds'][r]
        sets.append(dict(models=models,stats=dict(earth=row['native'][0],sky=row['native'][1],aligned=dict(aligned=len(matches),direct=row['overlay']['shared'])),align=dict(matches=matches)))
    for left,right in zip(*[s['models'] for s in sets]):
        nodes={**left['nodes'],**right['nodes']}
        edges={(a,b) for a,b,v in left['edges']+right['edges']}
        points=layout(nodes,edges)
        for m,other in [(left,right),(right,left)]:
            m['points']=points
            m['unique']=sorted(m['nodes'].keys()-other['nodes'].keys())
            arcs={(a,b) for a,b,*_ in other['edges']}
            for edge in m['edges']:edge.append(tuple(edge[:2]) not in arcs)
    return dict(sets=sets,summary=summary)
layers=['earth','sky']
data=[build(pair) for pair in names]
html=(root/'template.html').read_text().replace('__BOARD__',json.dumps(data,ensure_ascii=False).replace('</','<\\/'))
(root/'PCB-03.html').write_text(html)
