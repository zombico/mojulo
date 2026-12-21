def _best(takes, qualifies):
    # Keep the earlier take on a tie. Scores may be negative.
    winner = -1
    best_score = None
    for index, (score, samples) in enumerate(takes):
        if (winner == -1 or score > best_score) and qualifies(samples):
            winner, best_score = index, score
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
        # Count the first glimpse of the court, even if the fountain is still hidden.
        for left, right, trees in samples:
            if right > left:
                visible = [x for x in trees if left <= x <= right]
                return len(visible) == 2 and min(visible) < 0 < max(visible)
        return False

    return _best(takes, qualifies)


def receiver(takes):
    def qualifies(samples):
        # Interpret tuning in as the first lock, so silence at lock fails.
        for locked, floor, transmissions in samples:
            if locked:
                return [call for call, strength in transmissions if strength > floor] == ['SOS']
        return False

    return _best(takes, qualifies)


def solo(takes):
    def qualifies(samples):
        # The note explicitly allows an empty club before the first dancer.
        for house_open, cast in samples:
            if house_open and cast:
                return cast == ['Rue']
        return False

    return _best(takes, qualifies)
