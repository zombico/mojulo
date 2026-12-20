import tempfile,unittest,shutil,copy
import numpy as np
from audit import directory,original,fingerprint,verify,Path,desk,json,root,cases

class Changes(unittest.TestCase):
    def test_hidden(self):
        a=original[1]
        b={**a,'belfry':[0,0,0,0]}
        old=directory('original')
        self.assertEqual(fingerprint(old,'market1',a),fingerprint(old,'market1',b))
        self.assertNotEqual(fingerprint(old,'span1',a),fingerprint(old,'span1',b))
        self.assertEqual(fingerprint(directory('tower'),'span1',a),fingerprint(directory('tower'),'span1',b))

    def test_stale(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            for name in ['market.base','market.owner','market.conditioned','tags.json']:
                shutil.copyfile(name,folder/name)
            old=fingerprint(folder,'market0',original[0])
            data=folder/'market.base'
            content=bytearray(data.read_bytes())
            content[0]^=1
            data.write_bytes(content)
            with self.assertRaisesRegex(ValueError,'inputs changed'):
                verify(folder,original,{'market0':(old,None,None)})

    def test_provider(self):
        for i in range(3):
            def key(case):
                return fingerprint(directory(case),'market'+str(i),original[i])
            self.assertEqual(key('original')==key('provider'),i!=0)

    def test_ledger(self):
        log=json.loads((root/'results.json').read_text())
        for case in cases:
            r=log[case]
            self.assertEqual(r['legacyNew'],0)
            self.assertEqual(r['changed'],r['stale4d'])
            self.assertTrue(set(r['changed'])<=set(r['new']))
            self.assertTrue(set(r['review']['changed'])<=set(r['review']['new']))
            self.assertLessEqual(r['cost'],8)
        self.assertFalse(log['dread']['new'])
        self.assertTrue(log['dread']['review']['changed'])

if __name__=='__main__': unittest.main()
