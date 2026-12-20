import unittest
from study import validate,expand,read,build,zero,tags,root,views
import numpy as np
from PIL import Image

class Feedback(unittest.TestCase):
    def test_invalid(self):
        for name,row in [('maple',zero),('unknown',zero),('river',[1]*3),
                         ('river',[float('nan')]*4),('river',[True]*4),('river',[2]*4)]:
            with self.assertRaises(ValueError):
                validate([{name:row},{},{}])
        with self.assertRaises(ValueError):
            expand(read('draft'),[[],[],[]],[{'river':zero},{},{}])
        with self.assertRaises(ValueError):
            expand(read('draft'),[['river'],[],[]],[{'river':[1]*4},{},{}])

    def test_siblings(self):
        original=read('draft')
        a=expand(original,[['bridge'],[],[]],[{'bridge':zero},{},{}])
        self.assertEqual(original,read('draft'))
        self.assertNotEqual(a,original)
        self.assertEqual(a[1:],original[1:])

    def test_pixels(self):
        plans,parents=build(2)
        for view in views:
            owner=np.fromfile(view+'.owner','uint8').reshape(540,960)
            base=np.fromfile(view+'.base','uint8').reshape(540,960,3)
            for name,plan in plans.items():
                par=parents[name]
                for i,rows in enumerate(plan):
                    frame=f'{view}-{i}.webp'
                    img=np.asarray(Image.open(root/name/frame))
                    before=base if not par else np.asarray(Image.open(root/par/frame))
                    old=plans[par][i] if par else {}
                    keep=np.array([old.get(t,zero)==rows.get(t,zero) for t in tags])
                    self.assertFalse(np.any((img!=before).any(axis=2)&keep[owner]))
                    self.assertFalse(np.any((img!=base).any(axis=2)&np.array([rows.get(t,zero)==zero for t in tags])[owner]))

if __name__=='__main__':
    unittest.main()
