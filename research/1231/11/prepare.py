"""Give each operator a new home. Only the manual directory follows a handoff."""
import shutil,sys,subprocess
from pathlib import Path
base=Path(__file__).resolve().parent
prior={2:1,9:2,10:9,3:4,8:3,7:8,6:5,13:2,14:1}
for n in map(int,sys.argv[1:]):
    home=base/'homes'/str(n)/'state'
    log=base/'logs'/str(n)
    assert not home.exists() and not log.exists()
    key=Path('data/mojulo-lite.db.prime-world.manual')
    assert not (base/'seed'/key).exists()
    shutil.copytree(base/'seed',home)
    log.mkdir(parents=True)
    shutil.copyfile(base/'visits'/str(n)/'request.txt',log/'request')
    if n in (13,14):
        p=log/"request"
        p.write_text(p.read_text().replace(" Existing world reference journey. Studio reference sk_5vveaswpfr-level-run-0.",""))
        assert "journey" not in p.read_text() and "sk_" not in p.read_text()
    subprocess.run([sys.executable,base/'go.py',str(n)],check=True,stdout=subprocess.DEVNULL)
    if n in prior:
        source=base/'homes'/str(prior[n])/'state'/key
        if source.is_dir():
            shutil.copytree(source,home/key)
            print(n,'received',len(list(source.glob('*.json'))),'manual files')
        else:
            print(n,'no predecessor journal')
