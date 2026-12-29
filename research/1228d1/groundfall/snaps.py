from render import *
try:
 call,ev=openViewer()
 def page(name):
  Path(name+'.jpg').write_bytes(base64.b64decode(call('Page.captureScreenshot',format='jpeg',quality=94)['data']))
 for w,h in [(1200,955),(390,865)]:
  call('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=False)
  time.sleep(.18);page(str(w))
  assert ev('document.body.scrollWidth<=innerWidth')
 call('Emulation.setDeviceMetricsOverride',width=690,height=590,deviceScaleFactor=1,mobile=False)
 for i,t in enumerate([1.1,1.86,2.65,4.4]):
  for j,yaw in enumerate([0,86]):
   ev('window.gc?.()')
   still(ev,dict(clip='first',t=t,yaw=yaw,light=-32,finish='leg',version='14',zoom=10),'pose%d_%d'%(i,100*j))
finally:close()
