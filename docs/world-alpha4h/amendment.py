import numpy as np

def probe(id, reference, now):
    """Largest fraction of the original welcome still visible at either landing."""
    if id != 'empty_steps':
        raise KeyError(id)
    def gain(frames, view, box):
        def warmth(t):
            rgb = frames[view+t][box].astype(float).mean(axis=(0,1))
            return rgb @ np.array([.60,.55,-.15])
        return warmth('2') - warmth('1')
    scores = [0.]
    for view, box in [('span', np.s_[430:525,820:890]), ('cut', np.s_[402:496,709:835])]:
        base = gain(reference,view,box)
        if base <= 4:
            raise ValueError('Insufficient reference stair contrast')
        scores.append(gain(now,view,box)/base)
    return float(max(scores))
