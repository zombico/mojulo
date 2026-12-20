from desk import apply,empty,limit,key,frames,views
import unittest,tempfile,json
from pathlib import Path
import numpy as np
from PIL import Image

class Rules(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder=Path(tmp.name)
        self.state=empty()
        self.ask(dict(id='p',patch=[{},{},{}],see=[],lock=['1/roof']))

    def ask(self,*items,**extra):
        apply(self.state,dict(why='test',items=list(items),**extra),self.folder,2)

    def test_unlock(self):
        patch=[{},dict(roof=[.5,0,0,0]),{}]
        new=dict(id='q',parent='p',patch=patch,see=[])
        with self.assertRaises(ValueError): self.ask(new)
        with self.assertRaises(ValueError): self.ask(dict(new,reopen=['1/roof']))
        self.ask(dict(new,reopen=['1/roof'],reason='glare'))
        self.assertEqual(self.state['plans']['p']['locks'],['1/roof'])
        self.assertEqual(self.state['plans']['q']['locks'],[])
        with self.assertRaises(ValueError):
            self.ask(dict(id='x',patch=[{'maple':[.1,0,0,0]},{},{}],see=[]))

    def test_stop(self):
        with self.assertRaises(ValueError): self.ask(stop='p')
        self.ask(dict(id='p',see='all'))
        self.ask(stop='p')
        with self.assertRaises(ValueError): self.ask(dict(id='p',see='all'))

    def test_accounting(self):
        self.ask(dict(id='p',see=['cut0','cut0']),dict(id='x',parent='p',patch=[{},{},{}],see=['cut0']))
        self.ask(dict(id='x',see=['cut0']))
        self.assertEqual(len(self.state['cache']),1)
        self.state['cache'].update({str(i):'' for i in range(limit-1)})
        with self.assertRaises(ValueError): self.ask(dict(id='p',see=['span0']))
        self.assertEqual(len(self.state['cache']),limit)

    def test_parity(self):
        old=Path('review4c/d')
        if not old.exists(): self.skipTest('optional 4C comparison')
        from study import build
        plan=build(2)[0]['d']
        self.ask(dict(id='d',patch=plan,see='all'))
        for frame in frames:
            a=Image.open(self.folder/('d-'+frame+'.png'))
            b=Image.open(old/(frame[:-1]+'-'+frame[-1]+'.webp'))
            self.assertTrue(np.array_equal(np.asarray(a),np.asarray(b)))

if __name__=='__main__': unittest.main()
