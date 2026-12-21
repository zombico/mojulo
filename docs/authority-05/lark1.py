def ferry(bell, lights):
    # An answer must follow the ring in time and lie strictly east.
    # I assume a step is the shortest possible delay. "Crisp" might
    # impose a deadline, and "along his way" might mean the next stop.
    t, x = bell
    answers = [(s - t, y - x) for s, y in lights if s > t and y > x]
    if len(answers) != 1:
        return False
    # Unrelated flashes might count against the requested solo.
    if len(lights) != 1 or answers[0] != (1, 1):
        return None
    return True


def vigil(lights):
    # One breath means simultaneous flashes, with the keystone strictly
    # inside their span. A balanced pair could require equal distances,
    # or the director may specifically want the two arches.
    pairs = [(x, y) for t, x in lights for s, y in lights
             if t == s and x < 2 < y]
    if not pairs:
        return False
    if len(lights) != 2 or pairs[0] != (1, 3):
        return None
    return True


def curtain(frames):
    # Only lights in view can introduce the town. Ignore all later frames.
    # Does the introduction start with a clear view, even if it is dark,
    # or with the first visible light?
    dark_view = False
    for visible, lit in frames:
        sparks = set(visible).intersection(lit)
        if sparks:
            if len(sparks) != 1:
                return False
            return None if dark_view else True
        if visible:
            dark_view = True
    return False


probes = {
    # Yes permits skipping a station. No favors an adjacent answer.
    'ferry': ((18, 0), [(19, 2)]),
    # Yes allows unequal arms. No favors symmetry or the two arches.
    'vigil': ([(20, 0), (20, 3)],),
    # Yes allows a dark view before the spark. No requires it at first sight.
    'curtain': ([([1], []), ([1], [1]), ([], []), ([], []), ([], [])],),
}
