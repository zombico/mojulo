"""A local eligibility pass followed by inference over consistent orders."""
from collections import Counter, defaultdict
from itertools import permutations

_ORDERS = tuple("".join(p) for p in permutations("FGTV"))


def _scope(t):
    site, moment = t["site"], t["time"]
    if site in "KQDJ":
        return "market-old" if moment < 10 else "market-new"
    if site in "XWHLCR":
        return "crossing"
    area = "pier" if site == "P" else "garden"
    return area + ("-ominous" if 18 <= moment < 21 else "-relief")


def _local(places, t):
    if not t["online"]:
        return "", "unknown", "offline"
    site = t["site"]
    plaque = places[site]["plaque"]
    menu = set(t["requests"])
    reasons = []
    path = "none"
    if plaque == "quiet":
        reasons.append("quiet plaque")
    if site == "P" and t["pier_notice"]:
        reasons.append("pier notice")
    if plaque == "signal" and t["signal"] != "clear":
        reasons.append("signal reserved")
    if site in "BNSV" and t["privacy"] != "clear":
        reasons.append("private vigil")
    if reasons:
        menu.discard("F")
    if plaque == "route" and t["fog"]:
        path = "required"
        menu.discard("V")
        reasons.append("fog on route")
    return "".join(sorted(menu)), path, ", ".join(reasons)


def _first(order, menu):
    return next((a for a in order if a in menu), "-")


def _models(history):
    evidence = defaultdict(list)
    for h in history:
        if len(h["allowed"]) > 1 and h["choice"] in h["allowed"]:
            evidence[_scope(h)].append(h)
    models = {}
    for key, rows in evidence.items():
        models[key] = tuple(o for o in _ORDERS if all(
            _first(o, h["allowed"]) == h["choice"] for h in rows))
    return models


def _lookup(models, t):
    return models.get(_scope(t), _ORDERS)


def predict(places, history, tickets):
    models = _models(history)
    results = []
    for t in tickets:
        menu, path, reason = _local(places, t)
        scope = _scope(t)
        if len(menu) < 2:
            choice = menu or "-"
            detail = "sole option" if menu else "empty menu"
        else:
            orders = _lookup(models, t)
            winners = sorted({_first(o, menu) for o in orders})
            if len(winners) == 1:
                choice = winners[0]
                detail = scope + " ranks " + choice + " above " + menu.replace(choice, "")
            elif winners:
                choice = "?"
                detail = scope + " leaves " + "/".join(winners) + " unresolved"
            else:
                choice = "?"
                detail = scope + " has conflicting comparisons"
        results.append(dict(allowed=menu, choice=choice, path=path, scope=scope,
                            why=". ".join(filter(None, (reason, detail)))))
    return results


def _uncertainty(orders, menu):
    # A unit for an unresolved decision plus a fractional tie-breaker
    # for progress towards resolving it.
    counts = Counter(_first(o, menu) for o in orders)
    if len(counts) < 2:
        return 0
    return 1 + .2 * (1 - sum((n / len(orders)) ** 2 for n in counts.values()))


def ask(places, history, questions, tickets):
    models = _models(history)
    demand = defaultdict(Counter)
    locations = Counter()
    for t in tickets:
        menu = _local(places, t)[0]
        if len(menu) > 1:
            demand[_scope(t)][menu] += 1
            locations[_scope(t), t["site"], menu] += 1

    def loss(key, orders):
        return sum(n * _uncertainty(orders, menu)
                   for menu, n in demand[key].items())

    scores = {}
    best, pick = (1e-9, 0), None
    for i, q in enumerate(questions):
        key = _scope(q)
        menu = _local(places, q)[0]
        if len(menu) < 2 or key not in demand:
            continue
        if (key, menu) not in scores:
            orders = _lookup(models, q)
            groups = defaultdict(list)
            for order in orders:
                groups[_first(order, menu)].append(order)
            gain = 0
            if len(groups) > 1:
                gain = loss(key, orders) - sum(
                    len(g) * loss(key, g) for g in groups.values()) / len(orders)
            scores[key, menu] = round(gain, 10)
        score = scores[key, menu], locations[key, q["site"], menu]
        if score > best:
            best, pick = score, i
    return pick
