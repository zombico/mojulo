from pathlib import Path
Path('Earth-09-Fieldbook.html').write_text(Path('field.html').read_text().replace('DATA_HERE',Path('address.json').read_text()).replace('IMAGES_HERE',Path('images.json').read_text()))
