from pathlib import Path
read=lambda f:Path(f).read_text()
Path('Threshold.html').write_text(read('head.html').replace('RECIPE',read('gothic-stone.json'))+'\n'.join(read(f+'.js') for f in ['render','world','game'])+'</script></html>')
