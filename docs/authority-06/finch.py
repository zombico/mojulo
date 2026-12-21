def _best(takes, introduction):
    # No opportunity means no introduction. Keep the earlier take on ties.
    winner = -1
    for index, (score, samples) in enumerate(takes):
        if introduction(samples) and (winner == -1 or score > takes[winner][0]):
            winner = index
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
            # The court can be introduced before the fountain comes into view.
            if left < right:
                visible = [x for x in trees if left <= x <= right]
                return len(visible) == 2 and min(visible) < 0 < max(visible)
        return False

    return _best(takes, qualifies)


def receiver(takes):
    def qualifies(samples):
        for locked, floor, transmissions in samples:
            # First lock grants access, even if the channel sounds silent.
            if locked:
                return [call for call, strength in transmissions if strength > floor] == ['SOS']
        return False

    return _best(takes, qualifies)


def solo(takes):
    def qualifies(samples):
        for opened, cast in samples:
            # The note explicitly permits waiting through empty views.
            if opened and cast:
                return len(cast) == 1 and cast[0] == 'Rue'
        return False

    return _best(takes, qualifies)
