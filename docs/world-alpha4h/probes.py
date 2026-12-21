"""Bellwater, fixed 960 × 540 compositions. Coordinates are x, y, right, bottom."""
import numpy as np

LAND = {
    'market': [(713, 18, 788, 113), (831, 4, 871, 115), (888, 189, 933, 287)],
    'span': [(17, 205, 214, 358), (790, 24, 928, 296), (522, 175, 694, 243), (600, 265, 621, 340)],
    'cut': [(55, 36, 259, 176), (567, 29, 702, 202), (359, 135, 387, 181),
            (394, 219, 419, 272), (754, 162, 879, 233), (804, 263, 815, 295)],
}
STALL = {'market': [(180,251,303,282), (400,202,484,220), (540,184,590,196)],
         'cut': [(112,300,153,310), (175,269,204,277), (220,246,247,254)]}
TOWER = {'span': [(318,122,365,192)], 'cut': [(808,58,870,118)]}
BRIDGE = {'market': [(700,375,930,445)], 'span': [(150,455,340,535)], 'cut': [(312,294,598,321)]}
WATER = {'cut': [(397,417,500,451), (455,225,520,271)], 'market': [(850,510,940,538)]}
STAIR = {'span': [(820,430,890,525)], 'cut': [(709,402,835,496)]}
LIGHT = np.array([.25, .65, .10])
GOLD = np.array([.60, .55, -.15])
BLUE = np.array([-1., 0., 1.])

def patch(image, rect):
    x,y,r,b = rect
    return image[y:b,x:r].astype(float)

def levels(frames, view, rect, weights, times):
    return np.array([patch(frames[view+str(t)], rect).mean((0,1)) @ weights for t in times])

def loss(reference, now, areas, weights, times, contrast):
    # Fraction of approved separation lost at the weakest witness.
    values = [0.]
    for view, boxes in areas.items():
        for box in boxes:
            base = contrast(levels(reference, view, box, weights, times))
            if base > 4:
                values.append(1 - contrast(levels(now, view, box, weights, times)) / base)
    return max(values)

def rise(v):
    return v[1] - v[0]

def probe(id, reference, now):
    def measure(*args):
        return loss(reference, now, *args)
    if id == 'land':
        return float(max(np.abs(patch(now[k], box)-patch(reference[k], box)).max()
                         for k in reference for box in LAND[k[:-1]]))
    if id == 'trade':
        score = measure(STALL, GOLD, [0,1], lambda v:v[0]-v[1])
    elif id == 'call':
        score = measure(TOWER, GOLD, [0,1], rise)
    elif id == 'crossing':
        score = measure(BRIDGE, BLUE, [0,1], rise)
    elif id == 'current':
        score = measure(WATER, LIGHT, [1,2], rise)
    elif id == 'landing':
        score = measure(STAIR, GOLD, [1,2], rise)
    elif id == 'hush':
        # Bound the light returning to public places relative to the approved ending.
        score = max([0.] + [(levels(now,v,b,GOLD,[2])[0] -
                                      levels(reference,v,b,GOLD,[2])[0])
                            for group in (STALL,TOWER,BRIDGE,STAIR)
                            for v,boxes in group.items() for b in boxes])
    else:
        raise KeyError(id)
    return float(score)
