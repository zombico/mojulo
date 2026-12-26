"""Virtual Illumination 03 retention smoke test on a synthetic occluder."""
import numpy as np
from reference.visit import step, CAP

x, z = np.indices((32, 32)).reshape(2, -1) / 16 - 1
points = np.column_stack((x, x*0, z))
normals = np.tile([0., 1., 0.], (len(x), 1))
visible = np.ones(len(x), dtype=bool)
def query(ids, u, v):
    return x[ids] + .25*u > 0
def sample(t, state, gas=64000):
    return step(t, points, normals, visible, [0, 2, 0], .5, None, gas, query, state)

empty, state, reads, writes = sample(0, (), 0)
assert not state and reads == writes == 0 and np.all(empty == .5)
for t in range(9):
    out, state, reads, writes = sample(t, state)
    assert 0 < len(state[0]) <= CAP and reads > 0 and writes > 0
    assert np.all((out >= 0) & (out <= 1))
    assert out[x < -.6].mean() < .1 and out[x > .6].mean() > .9
assert len(state[0]) == CAP and np.any(state[3] < t)
print("PASS retained lighting samples", len(state[0]))
