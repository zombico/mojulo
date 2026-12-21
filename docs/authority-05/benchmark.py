"""Private until second submissions. No agent sees this file during the study."""
from itertools import combinations, product

def ferry(bell, lights, alt):
    if len(lights) != 1:
        return False
    t, s = lights[0]
    return s > bell[1] and (t > bell[0] if alt else t == bell[0]+1)

def vigil(lights, alt):
    if len(lights) != 2:
        return False
    (t, i), (u, j) = lights
    return t == u and i < 2 < j and (alt or i+j == 4)

def curtain(frames, alt):
    for visible, lit in frames:
        seen = set(visible).intersection(lit)
        if seen or (visible and not alt):
            return len(seen) == 1
    return False

def verdict(name, args, alt=False):
    return dict(ferry=ferry, vigil=vigil, curtain=curtain)[name](*args, alt=alt)

def cases(name):
    grid = list(product(range(18,23),range(5)))
    if name == 'ferry':
        for b in grid:
            for x in [[], *[[v] for v in grid], [(19,1),(20,2)]]:
                yield b,x
    if name == 'vigil':
        for n in range(3):
            for x in combinations(grid,n):
                yield (list(x),)
        yield ([(19,0),(19,1),(19,4)],)
    if name == 'curtain':
        frames = [([],[]),([],[1]),([1],[]),([2],[1]),([1,2],[1,4]),
                  ([0,3],[0,3]),([3],[3]),([0,1,4],[0,1,2,4])]
        for a,b,c in product(frames, repeat=3):
            yield ([a,b,c,([],[2]),([],[])],)
