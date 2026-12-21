"""Post-study transfer check. Export only the model at 15 for each stable patron."""
import run
import json
import numpy as np
from patrons import generate, bases
from editor import acquire


def successor(packet, features):
    # No answers, prior examples, patron labels or generator coefficients.
    w=np.asarray(json.loads(packet))
    return np.sign((features*w[:,None,:]).sum(axis=2))


if __name__=='__main__':
    ((x,c,labels),(u,ctx,y)),group,truth=generate()
    stable=np.isin(group,list(bases))
    weights,_,trace=acquire(x,c,lambda i:labels[np.arange(len(i)),i],'active',934,15)
    w=weights[-1,stable]
    predicted=np.sign(np.einsum('nd,nkd->nk',w,u[stable]))
    assert (predicted!=0).all()
    for decimals in (None,3,2,1):
        transfer=w if decimals is None else w.round(decimals)
        candidate=successor(json.dumps(transfer.tolist()),u[stable])
        print(decimals,'changed',int((predicted!=candidate).sum()),'of',candidate.size,
              'accuracy',float((candidate==y[stable]).mean()))
        if decimals is None:
            assert np.array_equal(predicted,candidate)
