"""Sunroom detail scheduler. A profile is an 11-bit timeline for one group."""

_COSTS = (96, 60, 330, 272, 664)
_BUDGET = 10670


def _loss(row):
    # Linear interpolation avoids inventing peaks between noisy measurements.
    x = [(row[t // 2] + row[(t + 1) // 2]) * .5 for t in range(11)]
    # If the group is absent in both frames, the L1 change of its
    # residual is bounded by |a-b| and a+b. Model mostly persistent
    # edges with a modest allowance for moving shadows and highlights.
    losses = []
    for m in range(2048):
        e = [0.0 if (m >> t) & 1 else x[t] for t in range(11)]
        motion = sum(abs(a - b) + .4 * min(a, b)
                     for a, b in zip(e, e[1:]))
        losses.append(sum(e) + (.65 * 11 / 10) * motion)
    return losses


def _frontier(by_cost):
    # A more expensive solution is useful only if it lowers error.
    best = float('inf')
    for gas in sorted(by_cost):
        loss, code = by_cost[gas]
        if loss < best:
            yield gas, loss, code
            best = loss


def _optimize(tables, patterns):
    # Minimize the additive estimate exactly for this set of patterns.
    partial = [(0, 0.0, ())]
    for unit, losses in zip(_COSTS, tables):
        options = {}
        for m, half_steps in patterns:
            gas = (unit // 2) * half_steps
            loss = losses[m]
            if gas not in options or loss < options[gas][0]:
                options[gas] = (loss, m)
        choices = list(_frontier(options))
        joined = {}
        for used, base, prev in partial:
            for extra, loss, m in choices:
                gas = used + extra
                if gas > _BUDGET:
                    break
                score = base + loss
                if gas not in joined or score < joined[gas][0]:
                    joined[gas] = (score, prev + (m,))
        partial = list(_frontier(joined))
    gas, score, profiles = partial[-1]
    masks = [sum(((m >> t) & 1) << i for i, m in enumerate(profiles))
             for t in range(11)]
    return score, gas, masks


def plan(probes):
    from itertools import combinations

    tables = [_loss(row) for row in zip(*probes)]
    # 0b11111111110 excludes the initial load from restart charges.
    patterns = [(m, 2*m.bit_count() + (m & ~(m << 1) & 2046).bit_count())
                for m in range(2048)]
    _, _, masks = _optimize(tables, patterns)
    if len(set(masks)) <= 4:
        return masks

    # If the unconstrained optimum uses too many masks, search all
    # partitions into four contiguous blocks. Adjacent blocks may agree.
    best = None
    for a, b, c in combinations(range(1, 11), 3):
        group_patterns = [0]
        for start, end in ((0, a), (a, b), (b, c), (c, 11)):
            bits = (1 << end) - (1 << start)
            group_patterns += [p | bits for p in group_patterns]
        candidate = _optimize(tables, [patterns[m] for m in group_patterns])
        if best is None or candidate < best:
            best = candidate
    return best[2]
