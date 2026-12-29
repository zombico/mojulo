"""Allocate refinement triangles across a fixed view of the sunroom."""

_COST = (96, 60, 330, 272, 664)
_LIMIT = 10670
_ALL = (1 << 11) - 1


def _choices(samples, cost, cap):
    # First estimate the magnitude of the residual image at every step.
    v = [0.5 * (samples[t // 2] + samples[(t + 1) // 2]) for t in range(11)]
    # Missing the refinement on just one side of an edge exposes the full
    # residual. Missing it on both sides exposes a change in magnitude
    # plus some turnover of the common part (moving shadows, sampling).
    # 11 / 10 normalizes the two means into units of summed frame error.
    weight = 0.65 * 11 / 10
    single = [a * (1 + weight * (1 if t in (0, 10) else 2))
              for t, a in enumerate(v)]
    # a + b - (2 - turnover) min(a,b) = |a-b| + turnover min(a,b).
    # Assume most of a fixed-view residual persists between adjacent steps.
    turnover = 0.35
    overlap = [weight * (2 - turnover) * min(a, b) for a, b in zip(v, v[1:])]

    # Each path is the 11-bit on/off history of a single refinement,
    # with bit zero at the start. Grouping by gas keeps the DP small.
    best = {}
    for on in range(_ALL + 1):
        changed = (on ^ (on << 1)) & (_ALL - 1)
        switches = changed.bit_count() if cap else 0
        if switches > cap:
            continue
        gas = cost * on.bit_count() + cost // 2 * (on & changed).bit_count()
        off = _ALL ^ on
        both = off & (off >> 1)
        loss = sum(a for t, a in enumerate(single) if off >> t & 1)
        loss -= sum(a for t, a in enumerate(overlap) if both >> t & 1)
        key = gas, switches
        if key not in best or loss < best[key][0]:
            best[key] = loss, on
    return [(g, s, e, p) for (g, s), (e, p) in best.items()]


def _allocate(probes, cap):
    # Multiple-choice knapsack. At each cost keep only the cheapest
    # estimated error and its list of histories. Prune dominated states.
    states = [(0, 0, 0.0, ())]
    for samples, cost in zip(zip(*probes), _COST):
        choices = _choices(samples, cost, cap)
        candidates = {}
        for used, turns, loss, paths in states:
            for gas, delta, error, path in choices:
                g = used + gas
                s = turns + delta
                if g > _LIMIT or s > cap:
                    continue
                key = s, g
                e = loss + error
                if key not in candidates or e < candidates[key][0]:
                    candidates[key] = e, paths + (path,)
        states = []
        record = [float('inf')] * (cap + 1)
        for s, g in sorted(candidates):
            e, paths = candidates[s, g]
            if e < record[s]:
                states.append((g, s, e, paths))
                record[s] = e
    _, _, _, paths = min(states, key=lambda state: (state[2], state[0]))
    return [sum(((p >> t) & 1) << i for i, p in enumerate(paths))
            for t in range(11)]


def plan(probes):
    # First optimize without counting switches. If the resulting set of
    # masks is too large, a total of three bit flips guarantees <=4 masks.
    masks = _allocate(probes, 0)
    if len(set(masks)) > 4:
        masks = _allocate(probes, 3)
    return masks
