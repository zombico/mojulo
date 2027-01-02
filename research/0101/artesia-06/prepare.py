"""Restore immutable inputs for a small Git checkout from the AR05 source pack."""
from pathlib import Path
from zipfile import ZipFile
import sys
source=Path(sys.argv[1] if len(sys.argv)>1 else '../Artesia-05-Study.zip')
inputs='three/LICENSE three/three.core.min.js three/three.module.min.js cast/artesia.gz cast/road.gz cast/carys.gz cast/escort.gz cast/captain.gz cast/ramba.gz kernel.mjs facts.json motion.json study.mjs LICENSE NOTICE ceres.mjs heroine.png kingdom.png'
with ZipFile(source) as pack:
 for name in inputs.split():
  path=Path(name)
  data=pack.read('AR05/'+name)
  if path.exists():
   if path.read_bytes()!=data:raise ValueError('Conflicting input: '+name)
  else:
   path.parent.mkdir(exist_ok=True,parents=True)
   path.write_bytes(data)
print('All inherited inputs verified.')
