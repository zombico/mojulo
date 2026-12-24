from desk import *
import random
rows=json.loads((root/'results.json').read_text())['worlds']
random.Random(19).shuffle(rows)
(root/'review').mkdir(exist_ok=True)
render([(root/'review'/f'{chr(i+65)}.png',r['images'][2]) for i,r in enumerate(rows)])
print([(chr(i+65),r['cell'],r['final']['welcome']) for i,r in enumerate(rows)])
