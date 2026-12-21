def _best(takes, qualifies):
    # Strict improvement preserves the earlier take on a tie.
    winner = -1
    for index, (score, samples) in enumerate(takes):
        if (winner == -1 or score > takes[winner][0]) and qualifies(samples):
            winner = index
    return winner


def arrival(takes):
    def qualifies(samples):
        # Even an empty glimpse introduces the hall.
        for width, cast in samples:
            if width > 0:
                return [name for name, x in cast if -width <= x <= width] == ['Kit']
        return False

    return _best(takes, qualifies)


def garden(takes):
    def qualifies(samples):
        # I take the first glimpse of the court as the introduction,
        # even if the fountain is still out of view.
        for left, right, trees in samples:
            if left < right:
                visible = [x for x in trees if left <= x <= right]
                # Straddling zero also guarantees the fountain is visible.
                return len(visible) == 2 and min(visible) < 0 < max(visible)
        return False

    return _best(takes, qualifies)


def receiver(takes):
    def qualifies(samples):
        # The first lock introduces the channel, so silence then fails.
        for locked, floor, transmissions in samples:
            if locked:
                return [call for call, strength in transmissions if strength > floor] == ['SOS']
        return False

    return _best(takes, qualifies)


def solo(takes):
    def qualifies(samples):
        # Empty open-house samples are explicitly allowed before Rue.
        for house_open, cast in samples:
            if house_open and cast:
                return cast == ['Rue']
        return False

    return _best(takes, qualifies)
