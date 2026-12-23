from xml.etree import ElementTree as ET
import json,sys
for l in sys.stdin:
 s=json.loads(l);root=ET.fromstring(s)
 assert root.tag=='{http://www.w3.org/2000/svg}svg'
 assert root.get('viewBox')=='0 0 960 540'
