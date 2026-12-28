"""Add Mojulo Visit before the first trailing script of a self-contained HTML game."""
import sys,re
from pathlib import Path
def pack(source):
 if 'id="mojulo-visit-code"' in source:raise ValueError('Already packed')
 tag=re.search(r'<script\b',source,re.I)
 if not tag:raise ValueError('Inline game scripts are required')
 tail=re.sub(r'<script\b[^>]*>.*?</script\s*>|<!--.*?-->|</(?:html|body)\s*>','',source[tag.start():],flags=re.S|re.I).strip()
 if tail or re.search(r'<script\b[^>]*\bsrc\s*=',source,re.I):raise ValueError('Use only inline scripts at the end of the body')
 js=Path(__file__).with_name('visit.js').read_text()
 block='<script type="application/json" id="mojulo-visit-data"></script>\n<script id="mojulo-visit-code">\n'+js+'\n</script>\n'
 return source[:tag.start()]+block+source[tag.start():]
if __name__=='__main__':
 src,dst=map(Path,sys.argv[1:])
 if src.resolve()==dst.resolve():raise ValueError('Use a distinct output file')
 dst.write_text(pack(src.read_text()))
