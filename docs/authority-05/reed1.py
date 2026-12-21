def ferry(bell, lights):
    # An answer must follow the ring and lie strictly east of it. I count
    # flashes, not distinct stations. No particular eastward distance is given.
    step, station = bell
    replies = [(t, x) for t, x in lights if t > step and x > station]
    if not replies:
        return False
    # Crisp suggests the next beat. A slower echo might qualify, and a
    # production might count only that first beat or allow unrelated lights.
    if replies[0][0] != step + 1:
        return None
    if len([x for t, x in replies if t == step + 1]) > 1:
        return False
    if len(lights) != 1:
        return None
    return True


def vigil(lights):
    # One breath calls for simultaneous flashes strictly on opposite sides.
    # A balanced pair can span either radius. Uneven spacing may suffice if
    # the keystone only has to lie inside the interval. Extra lights could
    # distract from the pair or be permissible background.
    for t, left in lights:
        for s, right in lights:
            if t == s and left < 2 < right:
                if len(lights) == 2 and left + right == 4:
                    return True
                return None
    return False


def curtain(frames):
    # Count only sparks in sight. The first encounter fixes the verdict,
    # unless a clear but dark view already counted as the introduction.
    saw_dark_view = False
    for visible, lit in frames:
        count = len(set(visible).intersection(lit))
        if count > 1:
            return False
        if count == 1:
            return None if saw_dark_view else True
        if visible:
            saw_dark_view = True
    return False


probes = {
    # Yes permits a silent beat. No favors immediate response.
    'ferry': ((18, 0), [(20, 1)]),
    # Yes permits unequal arms. No suggests centering or fixed positions.
    'vigil': ([(20, 0), (20, 3)],),
    # Yes starts at the first seen spark. No starts at the first clear view.
    'curtain': ([([], [0]), ([1, 2], []), ([2, 3], [2]), ([4], []), ([], [])],),
}
