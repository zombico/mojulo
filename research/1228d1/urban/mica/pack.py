import numpy as np

def pack(grid,boxes):
    out=np.zeros(grid.size,np.uint32)
    # Compact distant districts. Keep the middle in the near field verbatim.
    out[:1161216]=grid[::2,::2].ravel()
    out[1161216:1751040]=grid[:768,960:1728].ravel()
    b=boxes.astype(float)
    low=b[(b[:,2]<15)&(b[:,5]>1)]
    shore=low[(low[:,4]-low[:,1]>40)&(low[:,3]-low[:,0]<2)&(low[:,2]<1.1)]
    if len(shore)<2: return out
    for side,sign in enumerate([-1,1]):
        w=shore[np.argmax(sign*(shore[:,0]+shore[:,3]))]
        x=round(sign*(w[0]+w[3])*25)/50
        y=int(np.floor((w[1]+w[4])*.5))-160
        if not -128<=y<8064: continue
        out[1751040+2*side]=int(round(x*50)+200000)|((y+128)<<19)
        a=low.copy()
        if sign<0: a[:,[0,3]]=-a[:,[3,0]]
        a[:,[0,3]]-=x
        a[:,[1,4]]-=y
        a=a[(a[:,0]<8)&(a[:,3]>-.6)&(a[:,1]<330)&(a[:,4]>-10)]
        lamps=a[np.isin(a[:,6],[9,16])&(a[:,3]-a[:,0]<2)]
        peaks=(lamps[:,0]+lamps[:,3])/2
        bins=[]
        for i in range(4):
            if not len(peaks): break
            candidates,counts=np.unique(np.round(peaks,2),return_counts=True)
            peak=candidates[counts.argmax()]
            mask=abs(peaks-peak)<.53
            bins.append(np.mean(peaks[mask]))
            peaks=peaks[~mask]
        while len(bins)<4:
            test=np.arange(1.,8.,.25)
            bins.append(test[np.argmax(abs(test[:,None]-np.array([0]+bins)).min(1))])
        planes=np.array([0]+sorted(round(t*32) for t in bins))/32
        out[1751041+2*side]=sum((int(t*32)&255)<<(8*i) for i,t in enumerate(planes[1:]))
        boundaries=np.r_[-.65,(planes[1:]+planes[:-1])/2,planes[-1]+.3]
        for i,plane in enumerate(planes):
            slab=np.zeros((8,224,2560),np.uint8)
            items=a[(a[:,3]>boundaries[i])&(a[:,0]<boundaries[i+1])]
            # Paint far to near, keeping fine opaque details in front of lamps.
            for x0,y0,z0,x1,y1,z1,k in items[np.argsort(-items[:,0])]:
                lo=max(x0,boundaries[i])-plane
                hi=min(x1,boundaries[i+1])-plane
                v=2 if k==9 else 3 if k==16 else 1
                bottom=max(0,round((z0-1)*16/(1+.08*hi)))
                top=min(224,round((z1-1)*16/(1+.08*lo)))
                if bottom>=top: continue
                for j,s in enumerate((-7,-3.5,-1.8,-.55,.55,1.8,3.5,7)):
                    left=max(0,round((y0-max(lo*s,hi*s))*8))
                    right=min(2560,round((y1-min(lo*s,hi*s))*8))
                    if right>left: slab[j,bottom:top,left:right]=v
            bits=slab.reshape(-1,16)
            start=1751044+(side*5+i)*286720
            out[start:start+286720]=bits.astype(np.uint32)@(1<<(2*np.arange(16,dtype=np.uint32)))
    return out
