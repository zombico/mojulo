def ferry(bell, lights):
    # An answer follows the ring and lies strictly east. "Single" could
    # count only answers, so unrelated flashes need a ruling.
    t, x = bell
    answers = [(s, y) for s, y in lights if s > t and y > x]
    if len(answers) != 1:
        return False
    s, y = answers[0]
    # Crisp suggests a prompt reply. A later beat or a longer reach might
    # still count if the director allows more than a unit of separation.
    if len(lights) > 1 or s != t + 1 or y != x + 1:
        return None
    return True


def vigil(lights):
    # One breath suggests simultaneous flashes, strictly straddling 2.
    # Balance might mean mirror symmetry or just opposite sides.
    pairs = [(x, y) for t, x in lights for s, y in lights
             if t == s and x < 2 < y]
    if not pairs:
        return False
    # Unclear whether the duet must be isolated or hug the keystone.
    if len(lights) != 2 or pairs[0] != (1, 3):
        return None
    return True


def curtain(frames):
    # Hidden lights do not count. The opening may be the first clear
    # view or the first visible flash. Later frames are unrestricted.
    clear_before = False
    for visible, lit in frames:
        seen = len(set(visible).intersection(lit))
        if seen:
            if seen != 1:
                return False
            return None if clear_before else True
        if visible:
            clear_before = True
    return False


probes = {
    # Yes permits skipping a station. No favors requiring the next station.
    'ferry': ((18, 0), [(19, 2)]),
    # Yes permits unequal distances. No favors symmetry or adjacency.
    'vigil': ([(20, 0), (20, 3)],),
    # Yes lets a dark view precede the first spark. No makes the first
    # clear view decisive even if there is a single spark just afterward.
    'curtain': ([([0], []), ([1, 2], [1]), ([2, 3], [2, 3]),
                 ([4], []), ([], [])],),
}
