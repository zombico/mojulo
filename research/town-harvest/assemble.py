from pathlib import Path
Path('Where-the-Light-Lands.html').write_text(Path('viewer.html').read_text().replace('__DATA__',Path('work/frames.json').read_text()).replace('__PLAN__',Path('results.json').read_text()))
