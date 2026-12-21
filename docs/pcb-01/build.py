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
def model(which):
    rename={b:'e-'+a for a,b,*_ in matches} if len(which)==2 else {}
    def key(k,i):return rename.get(i,'s-'+i) if k==1 else 'e-'+i
    nodes={};edges=defaultdict(list)
    for k in which:
        for n in graphs[k]['nodes']:nodes.setdefault(key(k,n['id']),{})[layers[k]]=n
        for e in graphs[k]['edges']:edges[key(k,e['from']),key(k,e['to'])].append(dict(e,layer=layers[k]))
    pts=layout(nodes,edges)
    return dict(nodes=nodes,points=pts,edges=[[a,b,v] for (a,b),v in edges.items()])
data=dict(models=[model([0,1]),model([0]),model([1])],stats=result,align=align)
html=(root/'template.html').read_text().replace('__BOARD__',json.dumps(data,ensure_ascii=False).replace('</','<\\/'))
(root/'PCB-01.html').write_text(html)
