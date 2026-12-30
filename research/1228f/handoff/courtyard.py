"""Deterministic F06F commission. Output the creation request or the edit patch."""
import json
import sys

blocks = []

def box(x, y, z, w, d, h, paint, tone="prop", turn=0):
    blocks.append(dict(at=[round(t, 4) for t in (x, y, z)], size=[w, d, h],
                       tone=tone, paint="#" + paint, turn=turn))


wood, cedar, black, roof, brass = "9C3E2B", "632F27", "302932", "23404B", "D6A450"
box(0, 0, -.21, 11, 12, .2, "57625B", "floor")
for i in range(-3, 4):
    for j in range(5):
        box(i * .85, -5.4 + 1.2 * j, -.01, .837, 1.188, .01,
            ["BEB29B", "CFC1A8", "C8BAA4"][(i + 2 * j) % 3], "floor")
for side in (-1, 1):
    box(side * 4.25, 0, 0, 2.5, 12, .08, "627450")
    box(side * 5.4, 0, 0, .2, 12, 2.35, "E1C7A1", "wall")
    box(side * 5.4, 0, 2.35, .45, 12, .17, roof)
    for y in (-3, -.6, 2.8):
        x = side * (4.35 if y == -.6 else 4)
        box(x, y, .08, .23, .25, 2.6, cedar)
        for z, width, hue, dx in [(1.45, 1.8, "375254", 0), (2, 1.45, "477265", -.23),
                                  (2.62, 1.32, "70935F", .15), (3.1, 1, "91AA68", -.04)]:
            box(x + dx, y, z, width, width, .65, hue, turn=side*16)
        for j in range(4):
            box(x - side * (.42 + .21*j), y + .28*j, .08, .54, .45,
                .32 + .12*(j%3), ["3B5952", "688555", "85A353", "59774B"][j], turn=j*15)
# Three risers with contrasting fronts, stone treads and narrow leading edges.
for i in range(3):
    y = .34 + .68*i
    box(0, y, 0, 3.15, .68, .18*(i+1), "846753")
    box(0, y, .18*(i+1)-.054, 3.22, .68, .054, "E8CE9D")
box(0, 4.02, 0, 8.5, 3.96, .54, "966049")
box(0, 5.8, .54, 10.8, .25, 3.9, "B05236", "wall")
for x in (-3.3, -1.1, 1.1, 3.3):
    box(x, 5.54, .55, 2.08, .18, 2.95, "FFCC79")
    for dx in (-.98, -.51, 0, .51, .98):
        box(x+dx, 5.41, .55, .047, .1, 2.95, cedar)
    for j in range(7):
        box(x, 5.38, .6+j*.46, 2.1, .06, .044, cedar)
for x in (-4, -1.94, 1.94, 4):
    box(x, 2.65, .54, .49, .49, .26, black)
    box(x, 2.65, .80, .34, .34, 2.94, wood)
    for z in (.82, 3.30):
        box(x, 2.65, z, .37, .37, .11, brass)
    box(x, 2.65, 3.42, .72, .58, .25, cedar)
    box(x, 2.65, 3.67, 1.15, .75, .14, wood)
box(0, 2.60, 3.81, 9.3, .47, .32, wood)
box(0, 2.60, 4.13, 9.7, .49, .09, brass)
for i in range(5):
    box(0, 3.47+i*.22, 4.22+i*.17, 10.3-.42*i, 4.95-.46*i, .17,
        [black, roof, "315060", "3B606A", roof][i])
for j in range(24):
    box(-4.6+j*.4, 1.65, 4.05, .14, 1.25, .17, cedar)
# Low benches and the path either side of the steps.
for side in (-1, 1):
    box(2.89*side, 1.12, .12, 2.45, 1.76, .39, "496553")
    for j in range(7):
        box((1.9+j*.31)*side, 1.22, .51, .27, .75, .24+.12*(j%3),
            ["628051", "A44D39", "D77137"][j%3], turn=side*j*5)
    for j in range(4):
        box(side*2.9, 2.84+.65*j, .54, 2, .62, .04, "CD8358")

lamp_start = len(blocks)
for z, w, h, c in [(0,.68,.12,black),(.12,.54,.12,brass),(.24,.4,.17,black),
                    (.41,.20,.90,cedar),(1.31,.35,.12,brass),(1.43,.74,.11,black),
                    (1.54,.58,.77,"FFE88B"),(2.31,.73,.1,brass),(2.41,.97,.09,black),
                    (2.50,.74,.11,roof),(2.61,.52,.12,roof),(2.73,.15,.16,brass)]:
    box(-2.04, -.67, z, w, w, h, c)
for x in (-.30,.30):
    for y in (-.30,.30):
        box(-2.04+x, -.67+y, 1.54, .045, .045, .77, black)
for z in (1.62,2.18):
    box(-2.04, -.67, z, .646, .646, .038, cedar)

ref = "maple_court"
create = dict(ref=ref, title="Maple Court", manifest=dict(kind="greybox", walk=True,
              background="#99BACB", blocks=blocks))
edit = dict(ref=ref, patch=[dict(op="set", path=f"/blocks/{j}/at/0",
            value=round(blocks[j]["at"][0]+4.08, 4)) for j in range(lamp_start,len(blocks))])
if __name__ == "__main__":
    print(json.dumps({"create":create, "edit":edit}[sys.argv[1]]))
