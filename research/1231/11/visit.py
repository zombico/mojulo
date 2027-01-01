from pathlib import Path
import os,sys
root=Path(__file__).resolve().parent
n=int(sys.argv[1])
log=root/'logs'/str(n)
if len(sys.argv)>2:os.execv(sys.executable,[sys.executable,str(root/'go.py'),*sys.argv[1:]])
print('Creator request:',(log/'request').read_text())
if (log/'source.png').exists(): print('Picture to view with view_image:',log/'source.png')
print('Up to six operations including errors and help, after this free startup. Append', 'CLI arguments beginning with mojulo' if n%2 else "call TOOL_NAME 'JSON_OBJECT' (packed MCP)", 'to this exact same visit.py command for each operation. No other commands. You may use view_image on returned or supplied images. Stay local, do not publish, contact external services or queue external work. Finish once done. Report achieved result, evidence and number of calls briefly.')
print((log/'intro').read_text())
