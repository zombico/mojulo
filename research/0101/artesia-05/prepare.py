"""Copy only the named dependencies from the two earlier study packs."""
from pathlib import Path
from zipfile import ZipFile
import sys
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path("..")
inputs={
 '03':'three/LICENSE three/three.core.min.js three/three.module.min.js cast/artesia.gz cast/road.gz cast/carys.gz cast/escort.gz cast/captain.gz cast/ramba.gz kernel.mjs facts.json motion.json study.mjs LICENSE NOTICE',
 '04':'ceres.mjs heroine.png kingdom.png'
}
for n,names in inputs.items():
 with ZipFile(base/('Artesia-'+n+'-Study.zip')) as pack:
  for name in names.split():
   path=Path(name)
   data=pack.read('AR'+n+'/'+name)
   if path.exists():
    if path.read_bytes()!=data:raise ValueError('Different input already exists: '+name)
   else:
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_bytes(data)
 print('Verified inputs from AR'+n)
