def _best(takes, introduction):
    # Skip empty access. A failed first encounter is final, even if later
    # samples would qualify. No encounter means no qualifying introduction.
    winner = -1
    for index, (score, samples) in enumerate(takes):
        for sample in samples:
            result = introduction(*sample)
            if result is None:
                continue
            if result and (winner == -1 or score > best_score):
                winner, best_score = index, score
            break
    return winner


def arrival(takes):
    # The standing direction allows an empty view through the doors.
    def encounter(door_width, cast):
        if door_width > 0:
            visible = [name for name, x in cast if -door_width <= x <= door_width]
            if visible:
                return visible == ['Kit']

    return _best(takes, encounter)


def garden(takes):
    # The first planting triggers judgment, even before the fountain is
    # visible. Seeing only the fountain does not count as seeing a planting.
    def encounter(left, right, trees):
        if left < right:
            visible = [x for x in trees if left <= x <= right]
            if visible:
                # Straddling zero also guarantees the fountain is visible.
                return len(visible) == 2 and min(visible) < 0 < max(visible)

    return _best(takes, encounter)


def receiver(takes):
    # A silent lock is empty access, including signals at the noise floor.
    def encounter(locked, noise_floor, transmissions):
        if locked:
            heard = [name for name, strength in transmissions if strength > noise_floor]
            if heard:
                return heard == ['SOS']

    return _best(takes, encounter)


def solo(takes):
    # The local note explicitly permits an empty club.
    def encounter(house_open, cast):
        if house_open and cast:
            return len(cast) == 1 and cast[0] == 'Rue'

    return _best(takes, encounter)
