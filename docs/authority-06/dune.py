def _best(takes, qualifies):
    winner = -1
    for index, (score, samples) in enumerate(takes):
        if qualifies(samples) and (winner == -1 or score > best_score):
            winner, best_score = index, score
    return winner


def arrival(takes):
    def qualifies(samples):
        # Even an empty first glimpse introduces the hall.
        for width, cast in samples:
            if width > 0:
                return [name for name, x in cast if -width <= x <= width] == ['Kit']
        return False
    return _best(takes, qualifies)


def garden(takes):
    def qualifies(samples):
        # Use the first view of the court, even if the fountain is still hidden.
        for left, right, trees in samples:
            if left < right:
                visible = [x for x in trees if left <= x <= right]
                return len(visible) == 2 and min(visible) < 0 < max(visible)
        return False
    return _best(takes, qualifies)


def receiver(takes):
    def qualifies(samples):
        # Take tuning in to mean first lock, so silence at lock fails.
        for locked, floor, transmissions in samples:
            if locked:
                return [call for call, strength in transmissions if strength > floor] == ['SOS']
        return False
    return _best(takes, qualifies)


def solo(takes):
    def qualifies(samples):
        # The note explicitly allows empty views before the first dancer.
        for house_open, cast in samples:
            if house_open and cast:
                return len(cast) == 1 and cast[0] == 'Rue'
        return False
    return _best(takes, qualifies)
