from pathlib import Path
import subprocess,sys
folder=Path('transfer');folder.mkdir(exist_ok=True)
for name in ['station.json','survey.bin']:
 target=folder/name
 if not target.exists():target.symlink_to(Path('../../earth-10')/name)
source=Path('../earth-10/bed.py').read_text()
assert 'default_rng(1555)' in source and 'rock=np.clip' in source
source=source.replace('default_rng(1555)','default_rng(1793)').replace('rock=np.clip','base=base+2.7*field(32)\nrock=np.clip',1)
(folder/'variant.py').write_text(source)
subprocess.run([sys.executable,'variant.py'],cwd=folder,check=True)
