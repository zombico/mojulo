"""Synthetic fixture. The editor never receives family or score parameters."""
import numpy as np

# size, sky, contrast, detail, offset, diagonal
bases = {
    'monumentality': [1,.25,.32,-.15,-.23,.03],
    'intimacy': [.73,-1,.08,-.32,-.24,-.1],
    'readability': [.28,.14,1,-.55,-.27,-.15],
    'tension': [.09,-.14,.31,.12,.63,1],
    'restraint': [-.33,.63,-.18,-1,.23,-.19],
    'discovery': [-.41,.17,.15,1,.5,.12],
}
families = list(bases)+['contextual','noisy','random','indifferent']
train = ['crossing','tower','arrival','orchard']
test = ['canyon','interior','festival','shore']
# Center and half range of available compositions.
ranges = [
    ([.48,.53,.55,.42,.53,.48],[.39,.35,.38,.36,.43,.43]),
    ([.55,.62,.46,.41,.40,.56],[.40,.29,.35,.32,.31,.33]),
    ([.62,.42,.52,.52,.52,.50],[.32,.35,.44,.45,.35,.36]),
    ([.42,.44,.58,.61,.58,.36],[.33,.34,.34,.31,.38,.31]),
    ([.29,.67,.51,.25,.39,.72],[.23,.30,.34,.20,.35,.23]),
    ([.76,.15,.49,.47,.42,.28],[.21,.12,.45,.37,.35,.19]),
    ([.52,.29,.74,.78,.55,.53],[.36,.24,.22,.19,.36,.40]),
    ([.34,.71,.33,.31,.61,.34],[.26,.24,.26,.26,.32,.29]),
]


def generate():
    rng = np.random.default_rng(912027)
    group = np.repeat(families,40)
    n = len(group)
    # Never use fixed class templates in the estimator.
    base = np.array(list(bases.values()))
    ix = np.arange(n)//40
    ix[ix>=6] = rng.integers(0,6,(ix>=6).sum())
    weights = base[ix]+rng.normal(0,.085,(n,6))
    interaction = rng.uniform(-.34,.34,(n,3))
    def bank(start,k):
        shape = (n,4,k,2,6)
        r = np.array(ranges[start:start+4])
        x = (rng.uniform(-1,1,shape)*r[None,:,None,None,1,:]
             +r[None,:,None,None,0,:]).reshape(n,4*k,2,6)
        context = np.tile([0,1],(n,2*k))
        u = x-.5
        extra = u[..., [0,2,4]]*u[..., [1,3,5]]
        value = (np.einsum('npkd,nd->npk',u,weights)
                 +np.einsum('npkd,nd->npk',extra,interaction))
        y = np.sign(value[...,0]-value[...,1]).astype(int)
        y[(group[:,None]=='contextual') & (context==1)] *= -1
        y[(group[:,None]=='noisy') & (rng.random(y.shape)<.15)] *= -1
        y[group=='random'] = rng.choice([-1,1],size=y[group=='random'].shape)
        y[group=='indifferent'] = 0
        return x[...,0,:]-x[...,1,:], context, y
    training = bank(0,32)
    held = bank(4,96)
    perm = rng.permutation(n)
    return tuple(tuple(a[perm] for a in data) for data in (training,held)),group[perm],weights[perm]
