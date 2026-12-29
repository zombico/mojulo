from render import *
import sys
actor=sys.argv[1]
try:
 call,ev=openViewer()
 ev("window.gc?.()")
 still(ev,dict(actor=actor,clip='first',yaw=-35,finish='skin',zoom=7,t=1.86,hair='off' if 'bald' in sys.argv else 'tie'),actor,low=True)
finally:close()
