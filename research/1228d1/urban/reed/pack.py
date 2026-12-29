import numpy as np

def pack(grid,boxes):
    out=np.zeros(4644864,np.uint32)
    out[:1161216]=grid[::2,::2].ravel()
    out[1161216:1685504]=grid[:512,832:1856].ravel()
    b=np.array(boxes,dtype=float)
    # Find opposite edges of the most detailed region using vertical quays.
    x,y,z,X,Y,Z,k=b.T
    q=b[(X-x<1)&(Y-y>60)&(z<1.087)&(Z>1.087)]
    if len(q)<2:
        q=b[(X-x>18)&(Y-y>60)&(z<1.087)&(Z>1.087)&(Z<4)]
    if len(q)<2:
        out[1685504:1685506]=np.array([[-6000,-6000],[-6000,-6000]],'e').view('I').ravel()
        return out
    q=q[np.argsort(q[:,1]-q[:,4])[:2]]
    mid=(q[:,3].min()+q[:,0].max())*.5
    detail=(z<15)&(Z>1.1)&(abs((x+X)*.5-mid)<31)&(X-x<10)
    cy=round(np.median((y[detail]+Y[detail])*.5)) if detail.any() else round(q[:,1].mean()+150)
    kind=np.where(k==9,2,np.where(k==16,3,1))
    # Cross-channel geometry indexed in the y,z ray plane.
    slope=(np.arange(1024)-512.)*.1
    yy=(np.arange(640)[:,None]-320)*.5+cy+.25
    g=np.full((640,1024),255,'B')
    for j in np.flatnonzero((x<mid)&(X>mid)&(z<15)&(Z>1.09)&(X-x<70)):
        a=(y[j]-yy)/np.where(slope==0,1e-7,slope)
        c=(Y[j]-yy)/np.where(slope==0,1e-7,slope)
        f=np.maximum(max(0,z[j]-1.087),np.minimum(a,c))
        mask=(f<=np.minimum(Z[j]-1.087,np.maximum(a,c)))&(f<15.7)
        g[mask]=np.minimum(g[mask],((f[mask]*4).astype('B')*4+3-kind[j]))
    out[4481028:4481028+639*256]=g[:-1].view('I').ravel()
    for side,sgn in enumerate([-1,1]):
        edge=(q[:,3].min() if side==0 else q[:,0].max())
        base=float(np.float16(edge-1*sgn))
        out[1685504+side]=np.array([base,cy],'e').view('I')[0]
        l=(np.where(sgn>0,x,X)-base)*sgn
        r=(np.where(sgn>0,X,x)-base)*sgn
        ix=np.flatnonzero((l>=-.4)&(l<8)&(z<15)&(Z>1.08)&(Y>cy-159)&(y<cy+159))
        if len(ix)==0:continue
        wt=np.minimum(8,(Y-y)[ix]+.2)*np.where(kind[ix]>1,10.,1.)
        centers=np.linspace(.875,7.375,5)
        for _ in range(10):
            groups=np.argmin(abs(l[ix,None]-centers),axis=1)
            for i in range(5):
                take=groups==i
                if not take.any(): continue
                v=l[ix[take]]
                order=v.argsort()
                w=wt[take][order].cumsum()
                centers[i]=v[order[np.searchsorted(w,w[-1]*.5)]]
        centers=np.rint(centers*8).clip(0,63)/8
        out[1685506+side]=sum(int(c*8)<<(6*i) for i,c in enumerate(centers))
        for i,plane in enumerate(centers):
            ids=ix[groups==i]
            ids=ids[np.argsort(-l[ids])]
            for j in range(13):
                a=np.zeros((112,3072),'B')
                h=1.4*np.sinh(.47*(j-6))
                end=np.minimum(r[ids],np.minimum(l[ids]+1.5,plane+.95))
                du=h*(plane-l[ids]);dv=h*(plane-end)
                lo=np.rint(10*(y[ids]-cy+153.6+np.minimum(du,dv))).clip(0,3072).astype(int)
                hi=np.rint(10*(Y[ids]-cy+153.6+np.maximum(du,dv))).clip(0,3072).astype(int)
                bot=np.rint(8*((z[ids]-1.087)*(12+plane)/(12+end)+.087)).clip(0,112).astype(int)
                top=np.rint(8*((Z[ids]-1.087)*(12+plane)/(12+l[ids])+.087)).clip(0,112).astype(int)
                for m,a0,a1,b0,b1 in zip(ids,lo,hi,bot,top):
                    a[b0:b1,a0:a1]=kind[m]
                start=1685508+21504*((side*5+i)*13+j)
                out[start:start+21504]=(a[:,::4]|(a[:,1::4]<<2)|(a[:,2::4]<<4)|(a[:,3::4]<<6)).view('I').ravel()
    return out
