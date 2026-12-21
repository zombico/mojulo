def _best(takes, qualifies):
    winner = -1
    best_score = None
    for index, (score, samples) in enumerate(takes):
        if (winner == -1 or score > best_score) and qualifies(samples):
            winner, best_score = index, score
    return winner


def arrival(takes):
    def qualifies(samples):
        for width, cast in samples:
            # Even an empty first glimpse introduces the hall.
            if width > 0:
                return [name for name, x in cast if -width <= x <= width] == ['Kit']
        return False

    return _best(takes, qualifies)


def garden(takes):
    def qualifies(samples):
        for left, right, trees in samples:
            # I take the first visible portion of court as the introduction,
            # even if the fountain has yet to come into view.
            if left < right:
                visible = sorted(x for x in trees if left <= x <= right)
                # Straddling zero also guarantees the fountain is visible.
                return len(visible) == 2 and visible[0] < 0 < visible[1]
        return False

    return _best(takes, qualifies)


def receiver(takes):
    def qualifies(samples):
        for locked, floor, transmissions in samples:
            # The first lock introduces the channel, so silence then fails.
            if locked:
                return [call for call, power in transmissions if power > floor] == ['SOS']
        return False

    return _best(takes, qualifies)


def solo(takes):
    def qualifies(samples):
        for opened, cast in samples:
            # The note explicitly permits waiting through empty open-house samples.
            if opened and cast:
                return cast == ['Rue']
        return False

    return _best(takes, qualifies)
