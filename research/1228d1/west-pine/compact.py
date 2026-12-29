from relax import simplify
import json
n=.42
out=simplify('fine.dat','compact.dat',{117:.20*n,118:.068*n,119:.065*n,136:.12*n})
open('compact.json','w').write(json.dumps(out))
