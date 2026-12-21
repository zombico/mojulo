def _best(takes, judge):
    # None from a sample judge means the introduction hasn't happened yet.
    best = -1
    for index, (score, samples) in enumerate(takes):
        for sample in samples:
            verdict = judge(*sample)
            if verdict is None:
                continue
            if verdict and (best == -1 or score > takes[best][0]):
                best = index
            break  # A missed introduction is final. Equal scores keep the earlier take.
    return best


def arrival(takes):
    # The first glimpse of the hall counts, even if the stage is empty.
    def judge(width, cast):
        if width == 0:
            return None
        return [name for name, x in cast if -width <= x <= width] == ['Kit']

    return _best(takes, judge)


def garden(takes):
    # I take the first view of any court to count, even before 0 comes into view.
    def judge(left, right, trees):
        if left >= right:
            return None
        visible = [x for x in trees if left <= x <= right]
        return len(visible) == 2 and min(visible) < 0 < max(visible)

    return _best(takes, judge)


def receiver(takes):
    # Lock gives access to the channel. Silence at lock misses the cue.
    def judge(locked, noise_floor, transmissions):
        if not locked:
            return None
        return [call for call, strength in transmissions if strength > noise_floor] == ['SOS']

    return _best(takes, judge)


def solo(takes):
    # The note explicitly permits an open, empty club until a dancer appears.
    def judge(house_open, cast):
        if not house_open or not cast:
            return None
        return cast == ['Rue']

    return _best(takes, judge)
