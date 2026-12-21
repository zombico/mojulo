def _best(takes, observe, qualifies):
    # Under the standing direction, access alone never starts an introduction.
    best = -1
    best_score = None
    for index, (score, samples) in enumerate(takes):
        for sample in samples:
            content = observe(*sample)
            if not content:
                continue
            if qualifies(content) and (best == -1 or score > best_score):
                best, best_score = index, score
            # Even a failed first appearance settles this take. No appearance fails too.
            break
    return best


def arrival(takes):
    # Opening onto an empty hall is allowed. A shut door hides even center stage.
    def visible(width, cast):
        return [name for name, x in cast if width > 0 and -width <= x <= width]

    return _best(takes, visible, lambda names: names == ['Kit'])


def garden(takes):
    # The first visible planting counts even if the fountain is still hidden.
    def visible(left, right, trees):
        return [x for x in trees if left < right and left <= x <= right]

    def frames(trees):
        # Straddling zero in one interval guarantees fountain visibility.
        return len(trees) == 2 and min(trees) < 0 < max(trees)

    return _best(takes, visible, frames)


def receiver(takes):
    # A silent lock may precede the first audible transmission.
    def audible(locked, floor, transmissions):
        return [call for call, strength in transmissions if locked and strength > floor]

    return _best(takes, audible, lambda calls: calls == ['SOS'])


def solo(takes):
    # The note explicitly allows waiting through an empty open house.
    return _best(takes, lambda opened, cast: cast if opened else [],
                 lambda names: names == ['Rue'])
