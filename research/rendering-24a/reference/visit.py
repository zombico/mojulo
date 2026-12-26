import numpy as np
from scipy.spatial import cKDTree

SEED = 70331
RETENTION_PRICE = .01
TRANSFER = True
CAP = 6000

def _spread(x):
    x = (x | x << 16) & 0x030000ff
    x = (x | x << 8) & 0x0300f00f
    x = (x | x << 4) & 0x030c30c3
    return (x | x << 2) & 0x09249249

def _order(p):
    q = ((p-p.min(0))*1023/np.maximum(np.ptp(p,axis=0),1e-6)).astype(np.uint32)
    x,y,z = _spread(q.T)
    return np.argsort(x | y << 1 | z << 2)

def step(t,xyz,normals,visible,light,radius,box,remaining,query,state):
    light = np.asarray(light)
    rng = np.random.default_rng(SEED+t)
    ids = np.flatnonzero(visible)
    n = len(ids)
    out = np.full(len(xyz), .5, dtype=np.float32)
    if not n:
        return out, (), 0, 0
    if state:
        old, ends, bits, dates, utility, score = state
    else:
        old = np.empty(0,np.int32)
        ends = np.empty((0,3),np.float16)
        bits = dates = np.empty(0,np.uint8)
        utility = np.empty(0,np.float32)
        score = np.zeros((2,3))
    # Reserve output, all neighbor reads, scans, updates and retention.
    # t starts at 0. Even at 40k visible this leaves over 470 rays.
    budget = remaining/max(1,32-t)
    overhead = n*(.002+.0004*20)+.0004*(12*CAP+15000)+.002*(CAP+2100)
    overhead += RETENTION_PRICE*(CAP*16+48)/16 + 2
    rays = min(980, int(budget-overhead))
    if rays < 8:
        return out, (), 0, 0
    reads,writes = len(old)+3,0
    current = np.flatnonzero(visible[old] & (np.linalg.norm(ends.astype(float)-light,axis=1)<1.65*radius))
    def features(i):
        return np.column_stack((xyz[i],1.15*normals[i]))
    X = features(ids)
    bins = np.searchsorted([3.,6.],np.linalg.norm(X[:,:3]-light,axis=1))
    def sample(j):
        nonlocal writes
        r = np.sqrt(rng.random(len(j)))
        a = 2*np.pi*rng.random(len(j))
        u,v = r*np.cos(a),r*np.sin(a)
        e = light + radius*np.column_stack((u,np.zeros_like(u),v))
        y = np.asarray(query(ids[j],u,v)).reshape(-1).astype(np.uint8)
        writes += len(j)
        return e,y
    k = int(.70*rays)
    order = _order(X[:,:3])
    j = order[((np.arange(k)+rng.random(k))*n/k).astype(int)]
    e,y = sample(j)
    def fit(j,e,y):
        nonlocal reads
        ii = np.r_[old[current],ids[j]]
        src = features(ii)
        endpoints = np.vstack((ends[current],e))
        labels = np.r_[bits[current],y]
        # Discount endpoints lying outside this light disk in both models.
        excess = np.maximum(0,np.linalg.norm(endpoints-light,axis=1)-radius)
        flat = cKDTree(np.column_stack((src,.55*excess)))
        detailed = cKDTree(np.column_stack((src,.42*(endpoints-light))))
        reads += 3*len(ii)
        def estimate(x,m,delta=None,exclude=None):
            nonlocal reads
            tree = flat if delta is None else detailed
            z = np.column_stack((x,np.zeros(len(x)) if delta is None else delta*.42))
            d,a = tree.query(z,k=min(len(ii),m+int(exclude is not None)))
            reads += a.size
            w = 1/(.006+d*d)
            if exclude is not None:
                w[a==exclude[:,None]] = 0.
            return np.sum(w*labels[a],axis=1)/np.maximum(1e-12,w.sum(1))
        return estimate
    model = fit(j,e,y)
    a = model(X,3)
    selfid = len(current)+np.arange(k)
    base = model(X[j],4,exclude=selfid)
    fine = model(X[j],4,e-light,selfid)
    diff = (base-y)**2-(fine-y)**2
    observations = np.array([np.bincount(bins[j],weights=diff,minlength=3),
                             np.bincount(bins[j],minlength=3)])
    score = observations + (.85*score if TRANSFER else 0)
    mix = np.clip(.33+16*score[0]/(score[1]+120),.05,.94)
    weight = .13+4*a*(1-a)
    c = np.cumsum(weight[order])
    h = rays-k
    jj = order[np.searchsorted(c,(np.arange(h)+rng.random(h))*c[-1]/h)]
    ee,yy = sample(jj)
    j,e,y = np.r_[j,jj],np.vstack((e,ee)),np.r_[y,yy]
    model = fit(j,e,y)
    flat = model(X,5)
    # Four symmetric equal-area quadrant samples.
    detail = np.zeros(n)
    for s in range(4):
        theta = s*np.pi/2 + .37*t
        delta = radius*.64*np.array([np.cos(theta),0.,np.sin(theta)])
        detail += .25*model(X,3,np.broadcast_to(delta,(n,3)))
    p = flat + mix[bins]*(detail-flat)
    out[ids] = np.clip(p,0,1)
    priority = .35+4*p[j]*(1-p[j])+np.abs(y-p[j])
    key = np.r_[utility,priority].astype(np.float32)
    day = np.r_[dates,np.full(rays,t,np.uint8)]
    # A weighted draw without replacement gives old records a chance to persist.
    rank = rng.exponential(size=len(day))*(1+.09*(t-day.astype(int)))/key
    keep = np.argsort(rank)[:CAP]
    reads += 3*len(day)
    new = (np.r_[old,ids[j].astype(np.int32)][keep],
           np.vstack((ends,e.astype(np.float16)))[keep],
           np.r_[bits,y][keep],day[keep],key[keep],score)
    writes += len(keep)+3
    return out,new,reads,writes
