import numpy as np
from math import pi, cos, sin, tanh

def edit(scene,tri,keys):
    V=tri[:,:9].astype(float).reshape(-1,3,3)
    M=tri[:,9]
    remove=[]
    build=[]
    def f(m,a,b,c):
        build.append([*a,*b,*c,m])
    def q(m,a,b,c,d):
        f(m,a,b,c)
        f(m,a,c,d)
    if scene=='camera':
        def turn(x,z,m,n,profile,keep_end=False):
            # Re-use the base cap and the matching number of angular divisions.
            start=profile[0][1]
            on_start=np.abs(-V[:,:,1]-start)<1.e-5
            candidates=(M==m)&on_start.any(1)&~on_start.all(1)
            near=(np.linalg.norm(V[:,:,[0,2]]-[x,z],axis=2)<profile[0][0]+.001).all(1)
            side=candidates&near
            assert side.sum()==n*2
            stop=(-V[side,:,1]).max()
            cut=side
            if not keep_end:
                cut=cut|((M==m)&near&(abs(-V[:,:,1]-stop)<1.e-5).all(1))
            remove.extend(np.flatnonzero(cut).tolist())
            for i in range(n):
                def curve(t):
                    return [(x+r*cos(t),-y,z+r*sin(t)) for r,y in profile]
                A=curve(i*2*pi/n)
                B=curve((i+1)*2*pi/n)
                for j in range(1,len(A)):
                    q(m,A[j-1],A[j],B[j],B[j-1])
        turn(1.37,3.26,2,56,[(2.94,5.245),(2.934,5.327),(2.894,5.443),
                                (2.833,5.516),(2.79,5.535)],True)
        turn(1.37,3.26,0,56,[(1.73,5.908),(1.713,5.945),(1.651,5.955)])
        turn(-3.68,4.85,1,48,[(.42,2.025),(.42,2.376),(.378,2.441),(.297,2.454)])
        turn(-1.88,2.46,1,48,[(.56,2.039),(.56,2.252),(.431,2.306)])
        return remove,build

    def rail(x,y,z,w,d,h,m):
        B=np.array([[x+i*w/2,y+j*d/2,z-h/2] for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]])
        T=B+[0,0,h]
        q(m,*B[::-1])
        q(m,*T)
        for i in range(4):
            q(m,B[i-1],B[i],T[i],T[i-1])
    for x,y,w,d,h in [(4,.28,1.23,3.51,.842),(3.33,3.24,2.45,.79,.765),
                     (2.75,-.26,.58,.57,.488),(2.94,2.55,.58,.57,.488)]:
        chair=h<.6
        u=w/2-.087
        v=d/2-.087
        for s in [-1,1]:
            rail(x+s*u,y,.178 if chair else h-.103,.04,2*v,.049 if chair else .109,0)
            rail(x,y+s*v,.203 if chair else h-.103,2*u,.04,.049 if chair else .109,0)
    # Recover each blade by its stem position. Retain the two original colours.
    O=np.array([4.1,-2.43,.74])
    for m in [31,32,33,34,43,44,45,46,47]:
        long=m>40
        stride=4 if long else 2
        for ids in np.flatnonzero(M==m).reshape(-1,stride):
            g=V[ids]
            a=g[0,0]
            if np.linalg.norm((a-O)[:2])>(.07 if long else .6):
                continue
            remove.extend(ids.tolist())
            b=g[-1,1] if long else g[-1,2]
            start=O if long else a
            d=b-start
            L=np.linalg.norm(d[:2])
            u=np.array([-d[1],d[0],0])/L
            sign=np.sign(u@(g[0,2]-start))
            phase=23*d[0]+18*d[1]
            def point(t,edge):
                arc=sin(pi*t)
                P=start+d*t
                if long:
                    h=(b[2]-.74)/.8
                    P[2]=.74+h*(1.57*t-.77*t*t)+L*.19*arc
                    width=L*.143*arc**.87*(.73+.59*t)
                    dip=width*.73
                else:
                    P[2]+=.252*4*t*(1-t)
                    width=.184*arc**.78
                    dip=width*.47
                # Tapered crease with a little twist, softening away from the midrib.
                P+=u*.042*arc*sin(phase+2*t)
                if edge:
                    P+=sign*u*width*(1+.065*sin(phase+9*t))
                    P[2]+=width*sign*.32*sin(phase+3*t)-dip*(1+.14*cos(phase+12*t))
                if P[0]>4.61:
                    P[0]=4.61+.214*tanh((P[0]-4.61)/.214)
                return P
            N=8 if long else 5
            spine=[point(i/N,False) for i in range(N+1)]
            edge=[point(i/N,True) for i in range(N+1)]
            f(m,spine[0],spine[1],edge[1])
            for j in range(1,N-1):
                q(m,spine[j],spine[j+1],edge[j+1],edge[j])
            f(m,spine[-2],spine[-1],edge[-2])
    return remove,build
