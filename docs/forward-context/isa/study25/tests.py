from study import *
from scipy.sparse.csgraph import maximum_bipartite_matching
from scipy.sparse import csr_matrix
# Verify every declaration of feasibility independently of assignment costs.
bad=set(map(tuple,json.loads(Path('audit.json').read_text())['infeasible']))
for seed in range(SEEDS):
    for j,shock in enumerate(names):
        S,P,V,tie,perm,order=scene(seed,j)
        ok=(maximum_bipartite_matching(csr_matrix(V),perm_type='column')>=0).all()
        assert ok==((seed,shock) not in bad)
        assert np.array_equal(np.sort(perm),np.arange(M))
# A greedy assignment requires moving one incumbent and placing a second.
v=np.eye(N,dtype=bool);v[0,1]=True
local=np.arange(N);local[:2]=[1,-1]
assert (solve(v,local)!=local).sum()==2
assert np.array_equal(solve(v,np.arange(N)),np.arange(N))
print('All 640 feasibility checks and assignment fixtures passed.')
