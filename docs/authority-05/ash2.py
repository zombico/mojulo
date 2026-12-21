def ferry(bell, lights):
    # The accepted skip rules out a next-station requirement. Treat any
    # eastward distance alike. Only flashes after the bell can answer.
    t, x = bell
    answers = [(s, y) for s, y in lights if s > t and y > x]
    if len(answers) != 1:
        return False
    # Both approvals answer on the next beat. "Crisp" suggests this,
    # but the delay limit and permission for incidental lights are open.
    if len(lights) > 1 or answers[0][0] != t + 1:
        return None
    return True


def vigil(lights):
    # Read one breath as simultaneity. The rejected unequal pair favors
    # reflection about the keystone, perhaps limited to adjacent arches.
    pairs = [(x, y) for t, x in lights for s, y in lights
             if t == s and x < 2 < y and x + y == 4]
    if not pairs:
        return False
    # Neither a symmetric gate pair nor extra flashes have been settled.
    if len(lights) != 2 or pairs[0] != (1, 3):
        return None
    return True


def curtain(frames):
    # A dark first view failed even with a single spark immediately after.
    # Assume any visible station ends the mist. Hidden lights do not count,
    # and nothing later can change the introduction.
    for visible, lit in frames:
        if visible:
            return len(set(visible).intersection(lit)) == 1
    # Without a view the observer never meets a spark.
    return False
