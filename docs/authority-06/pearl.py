def _best(takes, introduction):
    # None skips a hidden sample. The first verdict settles the take.
    winner = -1
    for index, (score, samples) in enumerate(takes):
        for sample in samples:
            verdict = introduction(*sample)
            if verdict is None:
                continue
            if verdict and (winner == -1 or score > best_score):
                winner, best_score = index, score
            break
    return winner


def arrival(takes):
    def introduction(width, cast):
        # Even an empty first glimpse introduces the hall.
        if width == 0:
            return None
        return [name for name, x in cast if -width <= x <= width] == ['Kit']

    return _best(takes, introduction)


def garden(takes):
    def introduction(left, right, trees):
        # The court can come into view before the fountain, missing the cue.
        if left >= right:
            return None
        visible = [x for x in trees if left <= x <= right]
        return len(visible) == 2 and min(visible) < 0 < max(visible)

    return _best(takes, introduction)


def receiver(takes):
    def introduction(locked, noise_floor, transmissions):
        # First lock gives access, even if the channel is silent.
        if not locked:
            return None
        return [call for call, strength in transmissions
                if strength > noise_floor] == ['SOS']

    return _best(takes, introduction)


def solo(takes):
    def introduction(house_open, cast):
        # The explicit wait shifts the cue to the first visible dancer.
        if not house_open or not cast:
            return None
        return len(cast) == 1 and cast[0] == 'Rue'

    return _best(takes, introduction)
