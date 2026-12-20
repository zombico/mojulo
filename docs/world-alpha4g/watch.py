"""Bellwater. Keep the approved reading as a fixed reference."""
import numpy as np

# Each entry names a place, its moment, and the ground it should read against.
CUES = (
    ('south middle north', 0, 'arcade'),
    ('bridge', 0, 'bank'),
    ('bridge', 1, 'bank'),
    ('belfry', 1, 'karst'),
    ('water stair', 2, 'bank'),
    ('river', 2, 'bank'),
)
STILL = ('karst', 'maple', 'cascade')


def measure(scene):
    result = {}
    for view, frames in scene['images'].items():
        owner = scene['owner'][view]
        # Exact check across moments on the protected surfaces.
        change = np.any((frames[0] != frames[1]) | (frames[1] != frames[2]), axis=2)
        moved = np.bincount(owner[change], minlength=len(scene['tags']))
        ids = owner[1::3, 1::3].ravel()
        rgb = frames[:, 1::3, 1::3].reshape(3, -1, 3).astype(float)
        fields = {}
        for i, name in enumerate(scene['tags']):
            pixels = rgb[:, ids == i]
            count = pixels.shape[1]
            if not count:
                if moved[i] and name in STILL:
                    fields[name] = (0, np.zeros((3, 3)), np.zeros(3), True)
                continue
            r, g, b = pixels.transpose(2, 0, 1)
            light = .25*r + .65*g + .10*b
            # Light and warmth both attract the eye in this blue evening.
            color = np.stack((light, .42*(r-b), .45*(2*g-r-b)), axis=2)
            pull = light + .32*(r-b)
            j = int(.90*count)
            fields[name] = (count, color.mean(1), np.partition(pull, j)[:, j], bool(moved[i]))
        result[view] = fields
    return result


def start(scene):
    return measure(scene), scene['intent'], {}


def concerns(base, now):
    scores = {}
    def note(key, value):
        if value > .75:
            scores[key] = max(scores.get(key, 0), float(value))

    for view, ref in base.items():
        cur = now.get(view, {})
        def flag(reason, score):
            note(view + ' / ' + reason, score)

        for tag in STILL:
            if tag in cur and cur[tag][3]:
                flag(tag + ' changes during the vigil', 1.1)
        if not cur:
            flag('view missing', 2)
            continue

        for group, beat, ground in CUES:
            names = group.split() if group == 'south middle north' else [group]
            if names[0] not in ref:
                continue
            label = ('stalls' if len(names)>1 else group) + ' at ' + str(beat)
            size = sum(ref[k][0] for k in names)
            visible = sum(cur[k][0] for k in names if k in cur)
            flag(label + ' obscured', (1-visible/size)/.47)
            if not visible:
                continue
            def read(data):
                c = sum(data[k][0]*data[k][1] for k in names if k in data)
                c /= sum(data[k][0] for k in names if k in data)
                # The bridge turns from warm to cool before going quiet.
                if group == 'bridge':
                    pulse = (c[0,1]-c[1,1]) if beat == 0 else (c[1,0]-c[2,0])
                else:
                    pulse = c[beat,0] - max(c[t,0] for t in range(3) if t != beat)
                return pulse, c[beat]
            old, a = read(ref)
            new, b = read(cur)
            flag(label + ' loses its beat', (1-new/old)/.42)
            flag(label + ' too emphatic', (new/old-1)/.72)
            if ground in cur:
                shift = b-a-(cur[ground][1][beat]-ref[ground][1][beat])
                limit = {'belfry': 30, 'river': 14, 'bridge': 17}.get(group, 21)
                flag(label + ' recedes', -(shift[0]+.60*shift[1])/limit)
                flag(label + ' changes colour', np.linalg.norm(shift[1:])/15)

        # Look for a new rival, including a bright patch on a quiet surface.
        for tag, (n, colors, high, _) in cur.items():
            if n < 65:
                continue
            if tag not in ref:
                flag('newly visible ' + tag, n/850)
                continue
            _, before, peak, _ = ref[tag]
            delta = colors-before
            flag(tag + ' changes its timing',
                 np.linalg.norm(delta-delta.mean(0), axis=1).max()/17)
            for t in range(3):
                rise = high[t]-peak[t]
                limit = (22 if t==2 else 29) * max(1, (500/n)**.35)
                flag(tag + ' draws focus at ' + str(t),
                     min(rise/limit, (high[t]-76)/48))
    return scores


def step(state, scene):
    base, intent, reported = state
    scores = concerns(base, measure(scene))
    wake = intent != scene['intent']
    current = ['ending intent changed'] if wake else []
    memory = {}
    for reason, strength in sorted(scores.items(), key=lambda x: -x[1]):
        previous = reported.get(reason, 0)
        if strength >= 1 or previous:
            current.append(reason)
            if not previous or strength > previous * 1.65:
                wake = True
                previous = strength
            memory[reason] = previous
    return (base, scene['intent'], memory), bool(wake), current
