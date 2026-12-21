def ferry(bell, lights):
    # Yes to skipping a station suggests any strictly eastward distance.
    # I take an echo to follow the ring and "crisp" to favor the next
    # step. The director hasn't ruled on longer delays or on background
    # flashes outside the answering region.
    t, x = bell
    answers = [s for s, y in lights if s > t and y > x]
    if len(answers) != 1:
        return False
    if len(lights) != 1 or answers[0] > t + 1:
        return None
    return True


def vigil(lights):
    # The rejected uneven span suggests mirror symmetry around 2.
    # I assume reflection and timing shifts preserve the direction.
    # One breath requires simultaneity. The two gates might be too
    # distant if only the arches can hold the keystone. Extra flashes
    # might spoil an otherwise sufficient pair.
    pairs = [(x, y) for t, x in lights for s, y in lights
             if t == s and x < 2 < y and x + y == 4]
    if not pairs:
        return False
    if len(lights) != 2 or pairs[0] == (0, 4):
        return None
    return True


def curtain(frames):
    # The rejected dark opening makes the first nonempty view decisive,
    # even before a lantern appears. Hidden lights do not count. I assume
    # that never emerging from the mist fails the required introduction.
    for visible, lit in frames:
        if visible:
            return len(set(visible).intersection(lit)) == 1
    return False
