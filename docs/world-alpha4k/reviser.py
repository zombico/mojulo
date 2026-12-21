"""Bellwater. No state is retained between creator replies."""
from collections import Counter, defaultdict
from itertools import permutations
from math import log2

_ORDERS = list(permutations("FGTV"))
_ALL = (1 << len(_ORDERS)) - 1


def _wins(menu):
    masks = dict.fromkeys(menu, 0)
    for i, order in enumerate(_ORDERS):
        masks[next(x for x in order if x in menu)] |= 1 << i
    return masks


_MASKS = {m: _wins(m) for n in range(1, 16)
          for m in [''.join(x for j, x in enumerate('FGTV') if n & (1 << j))]}


def _local(places, t):
    if not t['online']:
        return '', 'unknown', 'offline'
    s = t['site']
    plaque = places[s]['plaque']
    options = set(t['requests'])
    reasons = []
    if plaque == 'quiet':
        reasons.append('quiet')
    if s == 'P' and t['pier_notice']:
        reasons.append('pier notice')
    if plaque == 'signal' and t['signal'] != 'clear':
        reasons.append('signal')
    if s in 'BNSV' and t['privacy'] != 'clear':
        reasons.append('privacy')
    if reasons:
        options.discard('F')
    route = t['fog'] and plaque == 'route'
    if route:
        options.discard('V')
        reasons.append('fog route')
    return ''.join(sorted(options)), 'required' if route else 'none', ', '.join(reasons) or 'open'


def _key(t):
    return t['site'], sum(t['time'] >= b for b in (4, 9, 10, 18, 21))


def _maps():
    # Nearby sites, shared role, and competing assignments for the margins.
    base = dict.fromkeys('KQDJ', 'market')
    base.update(dict.fromkeys('WHLCR', 'bridge'))
    base.update(dict.fromkeys('BNSV', 'garden'))
    base.update(dict.fromkeys('XP', 'water'))
    variants = [
        (1, {}), (.42, {'X':'quay'}), (.23, {'X':'market'}),
        (.19, {'J':'arcade'}), (.1, {'J':'water'}),
        (.28, {'WR':'gates'}), (.11, {'W':'market','R':'garden'}),
        (.13, {'WR':'gates','X':'gates'}), (.09, {'WXRP':'water'}),
        (.26, {'SV':'stairs'}), (.1, {'S':'water'}),
        (.1, {'P':'garden','X':'quay'}), (.08, {'C':'garden'}),
        (.09, {'JWR':'gates','SV':'stairs','X':'quay'}),
        (.07, {'WR':'gates','SV':'stairs','X':'quay','J':'arcade'})]
    for weight, edits in variants:
        zones = base.copy()
        for sites, name in edits.items():
            zones.update(dict.fromkeys(sites, name))
        # Which districts change at the return? Which changes expire?
        for odds, temporary, lasting in (
                (1, ('garden','stairs'), ()),
                (.66, (), ()),
                (.68, ('garden','stairs'), ('water',)),
                (.54, ('garden','stairs','water'), ()),
                (.28, ('garden','stairs'), ('bridge','gates')),
                (.2, (), ('water','bridge','gates')),
                (.15, (), ('garden','stairs','water')),
                (.13, ('garden','stairs','bridge','gates','water','market'), ())):
            labels = {}
            for site, zone in zones.items():
                for epoch in range(6):
                    tag = zone
                    if zone == 'market':
                        tag += '/commission' if epoch >= 3 else '/old'
                    if (epoch == 4 and zone in temporary) or (epoch >= 4 and zone in lasting):
                        tag += '/return'
                    labels[site, epoch] = tag
            yield weight * odds, labels


def _models(history):
    obs = [(_key(h), _MASKS[h['allowed']][h['choice']]) for h in history
           if len(h['allowed']) > 1 and h['choice'] in h['allowed']]
    models = []
    for prior, labels in _maps():
        evidence = defaultdict(list)
        for k, mask in obs:
            evidence[labels[k]].append((k, mask))
        fits = {}
        for zone, rows in evidence.items():
            # Rescue just the conflicting district with the cheapest feasible split.
            best = 0
            for cost, split in ((1, lambda k: ''), (.06, lambda k: '/'+str(k[1])),
                                (.04, lambda k: '/'+k[0]),
                                (.002, lambda k: '/'+k[0]+str(k[1]))):
                part = {}
                for k, mask in rows:
                    label = zone + split(k)
                    part[label] = part.get(label, _ALL) & mask
                score = cost
                for m in part.values():
                    score *= m.bit_count() / 24
                if score > best:
                    best, chosen, cuts = score, part, split
                if best and cost == 1:
                    break
            if not best:
                prior = 0
                break
            prior *= best
            fits.update(chosen)
            if zone not in chosen:
                for k, label in labels.items():
                    if label == zone:
                        labels[k] += cuts(k)
        if prior:
            models.append((prior, labels, fits))
    if not models:
        return [(1., {(s,e):s+'/'+str(e) for s,e in next(_maps())[1]}, {})]
    total = sum(m[0] for m in models)
    return sorted(((w/total, l, f) for w,l,f in models), key=lambda m:-m[0])


def _state(model, k):
    _, labels, fits = model
    zone = labels[k]
    return zone, fits.get(zone, _ALL)


def predict(places, history, tickets):
    models = _models(history)
    answers = []
    for t in tickets:
        menu, path, reason = _local(places, t)
        k = _key(t)
        zone, mask = _state(models[0], k)
        if len(menu) <= 1:
            choice = menu or '-'
            detail = 'local decision'
        else:
            votes = dict.fromkeys(menu, 0.)
            for model in models:
                w = model[0]
                _, possible = _state(model, k)
                for x, wins in _MASKS[menu].items():
                    votes[x] += w * (possible & wins).bit_count() / possible.bit_count()
            top = max(votes, key=votes.get)
            fixed = mask & _MASKS[menu][top] == mask
            choice = top if fixed and votes[top] >= .79 else '?'
            sources = [h['site']+str(h['time']) for h in history
                       if len(h['allowed']) > 1 and models[0][1][_key(h)] == zone]
            detail = ('orders from '+(','.join(sources) or 'no comparisons') +
                      f', {top} {votes[top]:.0%} across rival boundaries')
        answers.append(dict(allowed=menu, choice=choice, path=path,
                            scope=zone, why=f'{reason} | {zone} | {detail}'))
    return answers


def _select(places, history, questions, tickets, investigate):
    models = _models(history)
    demand = Counter((_key(t), m) for t in tickets
                     for m, _, _ in [_local(places,t)] if len(m)>1)
    # Within a district, information gain transfers only when the requested
    # comparisons are statistically dependent under the remaining orders.
    loads = []
    if investigate:
        for w, labels, fits in models:
            groups = defaultdict(Counter)
            for (k,m), n in demand.items():
                groups[labels[k]][m] += n
            loads.append(groups)
    best, index = 0, None
    cache = {}
    for i, q in enumerate(questions):
        menu, _, _ = _local(places,q)
        if len(menu) < 2:
            continue
        k = _key(q)
        marginal = dict.fromkeys(menu, 0.)
        gain = internal = exposure = 0.
        for j, model in enumerate(models):
            w = model[0]
            zone, mask = _state(model,k)
            count = mask.bit_count()
            outcomes = {x:mask & a for x,a in _MASKS[menu].items()}
            for x, part in outcomes.items():
                marginal[x] += w * part.bit_count()/count
            if investigate:
                group = loads[j][zone]
                exposure += w * sum(group.values())
                internal += w * sum(_entropy(p.bit_count()/count) for p in outcomes.values())
                for m,n in group.items():
                    key = mask,menu,m
                    if key not in cache:
                        cache[key] = _gain(mask, outcomes, m)
                    gain += w * n * cache[key]
        entropy = sum(_entropy(p) for p in marginal.values())
        if entropy < 1e-8:
            continue
        if investigate:
            # Mutual information with the map, scaled by affected workload.
            score = gain + .38 * (entropy-internal) * exposure + .025*entropy
        else:
            score = entropy
        if round(score, 9) > best:
            best, index = round(score, 9), i
    return index


def _entropy(p):
    return -p*log2(p) if p > 0 else 0.


def _gain(mask, outcomes, menu):
    # A correct decision earns one, an error loses four, abstention earns zero.
    def value(bits):
        hits = max((bits & m).bit_count() for m in _MASKS[menu].values())
        return max(0, 5*hits - 4*bits.bit_count())
    return (sum(value(p) for p in outcomes.values()) - value(mask))/mask.bit_count()


def ask(places, history, questions, tickets):
    return _select(places, history, questions, tickets, True)


def ask_uncertain(places, history, questions, tickets):
    return _select(places, history, questions, tickets, False)
