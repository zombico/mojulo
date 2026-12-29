import numpy as np
from math import sin,cos,pi

def edit(scene,tri,keys):
    F=[]
    D=[]
    P=tri[:,:9].reshape(-1,3,3)
    M=tri[:,9]
    def face(m,*vs):
        for i in range(2,len(vs)):
            F.append([*vs[0],*vs[i-1],*vs[i],m])
    def bridge(m,a,b):
        for i in range(len(a)):
            face(m,a[i-1],a[i],b[i],b[i-1])
    def solid(m,rings):
        face(m,*rings[0][::-1])
        for a,b in zip(rings,rings[1:]):
            bridge(m,a,b)
        face(m,*rings[-1])
    if scene=='camera':
        def turn(x,z,n,profile,materials):
            rings=[[(x+r*cos(t),-d,z+r*sin(t)) for t in np.arange(n)*(2*pi/n)] for r,d in profile]
            for a,b,m in zip(rings,rings[1:],materials):
                bridge(m,a,b)
        # Rolled seat of the optical element and lip of name ring
        turn(1.37,3.26,64,[(1.705,5.924),(1.69,5.986),(1.644,6.026),(1.55,6.019)],[0,15,5])
        turn(1.37,3.26,56,[(2.80,5.517),(2.811,5.559),(2.775,5.612),(2.724,5.591)],[2,0,2])
        # bottom plate, light break on top, stronger roll to underneath
        D.extend(np.where((M==1)&(P[:,:,2].max(1)<.34))[0])
        def plate(z,b):
            r=.9-b
            return [(s*5.625+r*cos(t),u*1.145+r*sin(t),z)
                    for j,(s,u) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])
                    for t in (j+np.arange(6)/5)*(pi/2)]
        solid(1,[plate(z,b) for z,b in [(.005,.074),(.036,.013),(.081,0),(.283,0),(.319,.013),(.335,.043)]])
        # retaining rings of plunger and release
        turn(-3.68,4.85,24,[(.482,2.024),(.475,2.096),(.413,2.144)],[0,1])
        turn(-3.68,4.85,24,[(.418,2.424),(.386,2.467),(.292,2.47)],[4,1])
        turn(-1.88,2.46,24,[(.388,2.379),(.361,2.406),(.324,2.381)],[1,0])
        return D,F
    def rect(x,y,z,w,d):
        return [(x+s*w/2,y+u*d/2,z) for s,u in [(1,1),(-1,1),(-1,-1),(1,-1)]]
    def box(m,x,y,z,w,d,h):
        solid(m,[rect(x,y,z+t*h/2,w,d) for t in [-1,1]])
    # replace chair blocks with tapered legs, open space below bent back
    for x,y in [(2.75,-.26),(2.94,2.55)]:
        local=np.all(np.abs(P[:,:,:2]-[x,y])<.30,axis=(1,2))
        D.extend(np.where(local&(((M==0)&(P[:,:,2].max(1)<.49))|((M==7)&(P[:,:,2].max(1)<1.06))))[0])
        for s in [-1,1]:
            for u in [-1,1]:
                solid(0,[rect(x+s*.248,y+u*.243,0,.038,.038),
                         rect(x+s*.203,y+u*.198,.45,.066,.066)])
            solid(7,[rect(x-.204,y+s*.198,.533,.06,.048),rect(x-.232,y+s*.198,.966,.030,.045)])
            box(7,x,y+s*.198,.401,.405,.031,.079)
            box(7,x+s*.203,y,.401,.031,.396,.079)
        # bent top rail
        spans=[]
        for i in range(-4,5):
            f=i/4
            u=x-.289+.069*f*f
            v=y+f*.285
            high=1.055-.019*f*f
            spans.append([(u+p,v,h) for p,h in [(0,.858),(.044,.858),(.044,high),(0,high)]])
        solid(7,spans)
    # desk rails mortised into legs, tongue to monitor foot
    for s in [-1,1]:
        box(0,4+s*.528,.28,.745,.043,3.31,.102)
        box(0,4,.28+s*1.668,.745,1.032,.043,.102)
    box(8,4.117,.42,.91,.343,.086,.028)
    # ferrules and bristle bundles
    handles=np.where((M==7)&(P[:,0,0]>-.85)&(P[:,0,0]<-.1)&(P[:,0,2]<.65)&(P[:,0,1]<.85)&(P[:,0,1]>.19))[0]
    for i,j in enumerate(handles[::28]):
        v=P[j,1]-P[j,0]
        v=v/np.linalg.norm(v)
        p=P[j,1]-[0,.013,0]
        side=np.array([v[2],0,-v[0]])
        def row(d,r):
            return [p+d*v+r*(side*cos(t)+np.array([0,sin(t),0])) for t in np.arange(6)*pi/3]
        a,b,c=row(-.047,.012),row(.006,.018),row(.042,.016+i%3*.002)
        m=[29,16,8,52][i%4]
        bridge(20,a,b)
        bridge(m,b,c)
        for k in range(6):
            face(m,c[k-1],c[k],p+v*(.070+.008*(i%4)))
    # both sides of each original blade, using stem attachment and vein positions
    ids=np.where((M>=31)&(M<=34))[0].reshape(-1,2)
    for j,k in ids:
        a,v,d=P[j].astype(float)
        b=P[k,2].astype(float)
        if not (a[0]>3 and a[1]<-1.7):continue
        D.extend([j,k])
        edge=d-v
        pc=a
        pe=a
        for i in range(1,7):
            t=i/6
            c=(1-t)*a+t*b+(4*t*(1-t))*(v-(a+b)*.5)
            e=c+edge*(sin(pi*t)**.78)
            e[2]+=sin(pi*t)*.029*cos(2*pi*t+v[2]*7)
            if i==1:face(M[j],a,c,e)
            elif i==6:face(M[j],pc,b,pe)
            else:face(M[j],pc,c,e,pe)
            pe,pc=e,c
    return D,F
