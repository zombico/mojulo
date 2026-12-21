def ferry(bell, lights):
    # The delayed echo failed. Require the very next beat, with no
    # restriction on how far east the lantern stands.
    step, station = bell
    answers = sum(t == step + 1 and x > station for t, x in lights)
    if answers != 1:
        return False
    # The review didn't settle whether unrelated flashes spoil a solo.
    return True if len(lights) == 1 else None


def vigil(lights):
    # The uneven pair failed. Assume simultaneous mirror positions around
    # station 2, allowing either radius since no particular arches are named.
    flashes = set(lights)
    for t, x in lights:
        if x < 2 and (t, 4 - x) in flashes:
            # The director hasn't said whether the pair must stand alone.
            return True if len(lights) == 2 else None
    return False


def curtain(frames):
    # A clear but dark view followed by a spark failed. The first sight
    # of any station therefore decides the scene. Hidden lights don't count.
    for visible, lit in frames:
        if visible:
            return len(set(visible).intersection(lit)) == 1
    # Assume an introduction must actually occur.
    return False
