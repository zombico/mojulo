import numpy as np

def pack(grid,boxes):
    out=np.array(grid,dtype='u4',order='C',copy=True).ravel()
    # Store active chart rows verbatim. The north margin decodes as ground.
    data=out[1536*2688:]
    data.fill(0)
    lights=boxes[np.isin(boxes[:,6],(9,16)) & (boxes[:,2]<16)]
    if not len(lights):return out
    x,y,z=((lights[:,:3]+lights[:,3:6])*.5).T
    cx=round((np.percentile(x,2)+np.percentile(x,98))*.5)
    cy=round(np.median(y))-160
    depths=np.abs(x-cx)
    # Quantize modes, merging nearby luminaires if they can share a layer.
    modes,weights=np.unique(np.rint(depths*10),return_counts=True)
    chosen=[]
    for i in weights.argsort()[::-1]:
        if all(abs(modes[i]-q)>6 for q in chosen):chosen.append(modes[i])
        if len(chosen)==4:break
    while len(chosen)<4:chosen.append(240+10*len(chosen))
    ds=np.array(sorted(chosen))*.1
    for _ in range(3):
        labels=np.abs(depths[:,None]-ds).argmin(axis=1)
        for i in range(4):
            u=depths[(labels==i)&(abs(depths-ds[i])<.68)]
            if len(u):ds[i]=np.mean(u)
    ds=np.rint(ds*6).clip(1,127).astype(int)
    # Find long quay edges parallel to these layers.
    X,Y,Z,A,B,C,K=boxes.T
    edges=boxes[(B-Y>32)&(A-X<1)&(Z<1.1)&(C>1.1)]
    rail=0 if not len(edges) else round(np.min(np.abs((edges[:,0]+edges[:,3])*.5-cx))*10)
    rail=min(255,rail)
    extra=np.min(abs(depths[:,None]-ds/6),axis=1)>.61
    level=int(np.clip(round(np.median(z[extra])) if extra.any() else 0,0,15))
    data[0]=int(cx+2200)+((int(cy)+512)<<13)+(rail<<25) if rail<128 else int(cx+2200)+((int(cy)+512)<<13)
    data[1]=sum(int(v)<<(i*7) for i,v in enumerate(ds))+(level<<28)
    atlas=data[2:409602].reshape(10,64,640)
    overhead=data[409602:491522].reshape(128,640)
    def stamp(img,row,col,lo,hi,kind,scale,rad):
        j0=max(0,int((lo[1]-cy-rad[0])*2));j1=min(640,int((hi[1]-cy+rad[0])*2)+1)
        i0=max(0,int((lo[2]-col-rad[1])*4));i1=min(len(img),int((hi[2]-col+rad[1])*4)+1)
        if j0>=j1 or i0>=i1:return
        ys=cy+.25+np.arange(j0,j1)*.5
        zs=col+.125+np.arange(i0,i1)[:,None]*.25
        def enc(a,b,n):
            return np.rint(a*b+(1<<(n-1))).clip(0,(1<<n)-1).astype('u4')
        v=kind<<30
        for side,a in enumerate((lo,hi)):
            t=side*15
            v=v|(int(enc(a[0]-row,scale,5))<<t)
            v=v|(enc(a[1]-ys,6,5)<<(t+5))
            v=v|(enc(a[2]-zs,16,5)<<(t+10))
        img[i0:i1,j0:j1]=v
    keep=boxes[(B>=cy)&(Y<cy+320)&(A>cx-24)&(X<cx+24)&(Z<16)&(C>1)&(A-X<2)]
    planes=np.r_[rail/10,ds/6]
    for b in sorted(keep,key=lambda a:a[6] in (9,16)):
        kind={9:2,16:3}.get(b[6],1)
        mid=(b[:3]+b[3:6])*.5
        dep=abs(mid[0]-cx)
        i=np.argmin(abs(planes-dep))
        if kind>1 and min(abs(planes[1:]-dep))>.61:
            stamp(overhead,level,cx-16,b[[2,1,0]],b[[5,4,3]],kind,4,(2.1,.75))
            continue
        if kind>1:i=1+np.argmin(abs(planes[1:]-dep))
        if abs(planes[i]-dep)>.62:continue
        if kind==1 and (i>1 or (i==1 and b[5]<2.9)):continue
        pos=int(mid[0]>cx)
        stamp(atlas[i*2+pos],cx+(2*pos-1)*planes[i],0,b[:3],b[3:6],kind,22,(1.95,.43) if kind>1 else (.16,.1))
    return out
