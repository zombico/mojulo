from pathlib import Path
read=lambda f:Path(f).read_text()
Path('Aphelion.html').write_text(read('head.html').replace('RECIPE',read('gothic-stone.json'))+'\n'.join(read(f+'.js') for f in ['render','world','round','station','extra','orbital','accumulate','visibility','game'])+'</script></html>')
