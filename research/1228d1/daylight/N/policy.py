"""Geometry scheduling with a separable approximation to RGB error."""

_COSTS = (96, 60, 330, 272, 664)
_LIMIT = 10670
_ALL = (1 << 11) - 1


def _options(column, cost):
    # Linear interpolation at the unsampled times.
    w = [(column[t // 2] + column[(t + 1) // 2]) / 2 for t in range(11)]
    # When the same group is missing twice, absolute change in its
    # error magnitude is a lower bound on temporal error. Allow some
    # extra change from moving highlights, shadows and sample noise.
    temporal = [abs(a - b) + 0.40 * min(a, b) for a, b in zip(w, w[1:])]
    scale = 0.65 * 11 / 10
    best = {}
    for pattern in range(_ALL + 1):
        # Bit t is active at time t. Charge every rising edge after t=0.
        starts = (pattern & ~(pattern << 1) & ~1).bit_count()
        gas = cost * pattern.bit_count() + (cost // 2) * starts
        spatial = change = 0.0
        previous = False
        for t, value in enumerate(w):
            missing = not (pattern & (1 << t))
            if missing:
                spatial += value
            if t:
                if previous and missing:
                    change += temporal[t - 1]
                elif missing:
                    change += value
                elif previous:
                    change += w[t - 1]
            previous = missing
        candidate = (spatial + scale * change, pattern)
        if gas not in best or candidate < best[gas]:
            best[gas] = candidate
    # Keep the lower envelope plus the all-on option, which can
    # simplify the mask set even when a cheaper pattern ties it.
    lowest = float("inf")
    for gas, (loss, pattern) in sorted(best.items()):
        if gas >= 11 * cost:
            break
        if loss < lowest:
            yield gas, loss, pattern
            lowest = loss
    yield 11 * cost, 0.0, _ALL


def _combine(options, max_varying=None):
    # Each frontier holds (gas, loss, patterns) for a prefix of groups.
    frontiers = {0: [(0, 0.0, ())]}
    for group in options:
        pools = {}
        for count, frontier in frontiers.items():
            for cost, loss, pattern in group:
                new_count = count
                if max_varying is not None and pattern not in (0, _ALL):
                    new_count += 1
                    if new_count > max_varying:
                        continue
                pool = pools.setdefault(new_count, {})
                for gas, error, path in frontier:
                    total = gas + cost
                    if total > _LIMIT:
                        break
                    score = error + loss
                    if total not in pool or score < pool[total][0]:
                        pool[total] = score, path + (pattern,)
        frontiers = {}
        for count, pool in pools.items():
            lowest = float("inf")
            rows = []
            for gas, (error, path) in sorted(pool.items()):
                if error < lowest:
                    rows.append((gas, error, path))
                    lowest = error
            if rows:
                frontiers[count] = rows
    _, _, path = min((rows[-1][1], rows[-1][0], rows[-1][2])
                     for rows in frontiers.values())
    return [sum(1 << i for i, bits in enumerate(path) if bits & (1 << t))
            for t in range(11)]


def plan(probes):
    options = [list(_options(column, cost))
               for column, cost in zip(zip(*probes), _COSTS)]
    masks = _combine(options)
    if len(set(masks)) > 4:
        # Two varying binary groups always fit in four masks.
        masks = _combine(options, max_varying=2)
    return masks
