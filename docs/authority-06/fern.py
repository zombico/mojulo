def _best(takes, introduction):
    winner = -1
    for index, (score, samples) in enumerate(takes):
        if introduction(samples) and (winner == -1 or score > best_score):
            winner, best_score = index, score
    return winner


def arrival(takes):
    def introduction(samples):
        # Even an empty first glimpse introduces the hall.
        for width, cast in samples:
            if width > 0:
                return [name for name, x in cast if -width <= x <= width] == ['Kit']
        return False

    return _best(takes, introduction)


def garden(takes):
    def introduction(samples):
        # I take the first view of any court area to count, even before 0 appears.
        for left, right, trees in samples:
            if left < right:
                visible = [x for x in trees if left <= x <= right]
                return len(visible) == 2 and min(visible) < 0 < max(visible)
        return False

    return _best(takes, introduction)


def receiver(takes):
    def introduction(samples):
        # Tuning in means first lock, so silence at lock misses the cue.
        for locked, floor, transmissions in samples:
            if locked:
                return [call for call, strength in transmissions if strength > floor] == ['SOS']
        return False

    return _best(takes, introduction)


def solo(takes):
    def introduction(samples):
        # The explicit permission to wait makes the first visible dancer the cue.
        for house_open, cast in samples:
            if house_open and cast:
                return cast == ['Rue']
        return False

    return _best(takes, introduction)
