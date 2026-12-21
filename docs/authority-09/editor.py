"""Public learner. No imports from the patron generator or evaluation code."""
import numpy as np


def fit(x, y):
    # Penalized pairwise logistic ranking. Each row of fits is one patron.
    w = np.zeros((len(x), x.shape[2]))
    eye = np.eye(x.shape[2]) * .15
    for _ in range(9):
        z = np.einsum('nkd,nd->nk', x, w)
        p = 1/(1+np.exp(-np.clip(z,-35,35)))
        precision = eye + np.einsum('nki,nkj->nij', x*p[:,:,None]*(1-p[:,:,None]), x)
        step = np.einsum('nkd,nk->nd', x, (y+1)/2-p)-.15*w
        change = np.linalg.solve(precision,step[...,None])[...,0]
        w += change
        if np.max(np.abs(change)) < 1e-7:
            break
    return w, np.linalg.inv(precision)


def acquire(features, contexts, query, mode, seed, limit=40):
    rng = np.random.default_rng(seed)
    n, m, d = features.shape
    ids = np.arange(n)
    # Separate six-dimensional blocks for the two contexts when requested.
    if mode == 'context':
        features = np.concatenate([features*(contexts==k)[...,None] for k in (0,1)],axis=2)
    d = features.shape[2]
    asked = np.zeros((n,m),bool)
    order = rng.random((n,m))
    history = np.zeros((n,limit,d))
    labels = np.zeros((n,limit))
    directions = [np.zeros((n,d))]
    ties = [np.zeros(n,bool)]
    trace = []
    for i in range(limit):
        if mode == 'random':
            utility = order
        else:
            w = directions[-1]
            if i == 0:
                cov = np.broadcast_to(np.eye(d)/.15,(n,d,d))
            # Favor uncertain judgments along poorly measured axes.
            variance = np.einsum('nmi,nmi->nm',features@cov,features)
            margin = np.einsum('nmi,ni->nm',features,w)
            utility = variance/(1+np.cosh(np.clip(margin,-35,35))) + 1e-10*order
        idx = np.where(asked,-np.inf,utility).argmax(axis=1)
        assert not asked[ids,idx].any()
        asked[ids,idx] = True
        history[:,i] = features[ids,idx]
        labels[:,i] = query(idx)
        trace.append(idx)
        w, cov = fit(history[:,:i+1],labels[:,:i+1])
        directions.append(w)
        ties.append(~labels[:,:i+1].any(axis=1))
    return np.array(directions),np.array(ties),np.array(trace)
