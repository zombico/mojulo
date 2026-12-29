import numpy as np
from math import sin,cos,pi

def edit(scene,tri,keys):
    new=[]
    gone=[]
    def face(m,*pts):
        for j in range(2,len(pts)):
            new.append([*pts[0],*pts[j-1],*pts[j],m])
    def join(m,rows,close=False):
        for a,b in zip(rows,rows[1:]):
            for i in range(len(a)):
                face(m,a[i-1],a[i],b[i],b[i-1])
        if close:
            face(m,*rows[0][::-1])
            face(m,*rows[-1])
    if scene=='camera':
        def turn(m,x,z,profile,n):
            join(m,[[(x+r*cos(i*2*pi/n),-d,z+r*sin(i*2*pi/n)) for i in range(n)] for r,d in profile])
        # Retainer at end of tapered lens barrel. Tail is captured
        # between the flared hood and the first black baffle.
        turn(0,1.37,3.26,[(2.78,5.505),(2.803,5.535),
                          (2.802,5.59),(2.765,5.63),(2.726,5.63),(2.703,5.58)],56)
        # Rolled lip around each window. Window sizes in the source
        # include the corner arcs. Keep arc centres fixed on offset.
        for x,w,h in [(4.32,1.96,1.19),(1.85,1.24,.89),(-2.25,.8,.67)]:
            def window(r,d):
                pts=[]
                for j in range(4):
                    for i in range(5):
                        t=(j+i/4)*pi/2
                        pts.append((x+(1 if j in (0,3) else -1)*(w/2-.05)+r*cos(t),
                                    -d,6.8+(1 if j<2 else -1)*(h/2-.05)+r*sin(t)))
                return pts
            join(1,[window(r,d) for r,d in [(.149,2.094),(.164,2.158),
                                           (.129,2.197),(.081,2.197),(.055,2.11)]])
        # Captive push button, raised surround. Edge of operating lever.
        turn(1,-3.68,4.85,[(.406,2.361),(.431,2.403),(.39,2.456),
                             (.337,2.456),(.306,2.422)],32)
        turn(4,-1.88,2.46,[(.375,2.34),(.406,2.375),(.373,2.406),(.339,2.378)],32)
        return gone,new

    # Easel axes right, up, towards painter.
    ca,sa=cos(.8),sin(.8)
    def world(x,h,d):
        return [-1.44+ca*x+sa*d,.82+sa*x-ca*d,h]
    def box(m,x,h,d,W,H,D,bevel=0):
        a=W/2
        b=D/2
        k=bevel
        if k:
            base=[(-a+k,-b),(a-k,-b),(a,-b+k),(a,b-k),(a-k,b),(-a+k,b),(-a,b-k),(-a,-b+k)]
        else:
            base=[(-a,-b),(a,-b),(a,b),(-a,b)]
        join(m,[[world(x+s,v,d+t) for s,t in base] for v in [h-H/2,h+H/2]],True)
    def pin(x,h,levels,n=10,m=8):
        join(m,[[world(x+r*cos(i*2*pi/n),h+r*sin(i*2*pi/n),d)
                 for i in range(n)] for r,d in levels],True)

    # Make the layered work sit on the paper as a low relief and
    # set its bottom edge onto the ledge. Keep all its cut lines.
    p=tri[:,:9].reshape(-1,3,3).astype(float)
    dx,dy,v=np.moveaxis(p-[-1.44,.82,0],-1,0)
    x=ca*dx+sa*dy
    d=sa*dx-ca*dy
    c,s=cos(.14),sin(.14)
    b=(v-1.462)*c-(d-.075)*s
    t=(v-1.462)*s+(d-.075)*c
    panel=(abs(x)<.571)&(abs(b)<.646)&(t>-.031)&(t<.111)
    for j in np.flatnonzero(panel.all(axis=1)):
        gone.append(j)
        u=t[j]
        # Leave a wood back and a thin matting layer
        q=np.interp(u,[-.031,-.03,.026,.03,.044,.047,.06,.069,.079,.08,.11,.111],
                      [-.031,-.03,.029,.03,.031,.0315,.033,.034,.035,.036,.0405,.041])
        face(int(tri[j,9]),*[world(X,1.4808+B*c+Q*s,.075-B*s+Q*c) for X,B,Q in zip(x[j],b[j],q)])

    # Terminate the sliding mast below its guide, clear of the floor.
    mast=(abs(x)<.056)&(abs(d+.095)<.048)&(v<2.541)
    for j in np.flatnonzero((tri[:,9]==24)&mast.all(axis=1)&(v<0).any(axis=1)):
        gone.append(j)
        row=p[j].copy()
        row[row[:,2]<0,2]=.618
        face(24,*row)
    box(0,0,.697,-.092,.144,.074,.123,.008)
    # Extend load-bearing shoe to the plane of both front legs.
    box(7,0,.738,.074,1.026,.099,.114,.012)
    box(0,0,.768,-.008,.31,.089,.12)
    box(24,0,.804,.278,1.46,.084,.032,.008)
    # Mast and tripod head
    box(7,0,2.26,-.153,.678,.127,.11,.01)
    box(0,0,2.245,-.236,.184,.093,.069)
    # Sliding upper jaw. Its lower lip captures the top of the picture.
    box(24,0,2.161,-.005,.228,.076,.194,.011)
    box(7,0,2.121,.037,.216,.066,.04,.008)
    box(8,0,2.177,-.094,.146,.11,.121)
    pin(0,2.162,[(.033,.087),(.033,.103),(.018,.105),(.018,.13)])
    box(8,0,2.162,.134,.102,.025,.027,.007)
    for sign in [-1,1]:
        pin(sign*.283,2.261,[(.024,-.119),(.024,-.081),(.016,-.074)],8)
        pin(sign*.46,.735,[(.024,.119),(.024,.143),(.015,.151)],8)
    # Front leg pair is braced below the picture
    box(7,0,.372,.162,1.099,.068,.054,.009)
    for sign in [-1,1]:
        pin(sign*.539,.372,[(.023,.171),(.023,.219),(.016,.224)],8)
    # Hinged tie between rear prop and front stretcher.
    box(8,0,.366,-.053,.039,.014,.41)
    box(8,0,.351,-.479,.039,.014,.498)
    box(8,0,.359,-.245,.045,.028,.039,.008)
    box(8,0,.352,-.722,.079,.026,.058)
    return gone,new
