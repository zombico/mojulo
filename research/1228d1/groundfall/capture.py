from pathlib import Path
import json,base64,subprocess,tempfile,os,time
def openViewer():
 global proc,stream,sender,current,num,td
 td=tempfile.TemporaryDirectory(dir='/dev/shm')
 r1,w1=os.pipe()
 r2,w2=os.pipe()
 args=[os.environ.get('CHROMIUM','/tmp/chromium'),'--user-data-dir='+td.name,'--no-first-run','--disable-background-networking','--disable-dev-shm-usage','--disable-extensions','--no-sandbox','--remote-debugging-pipe','--in-process-gpu','--no-zygote','--single-process','--disable-gpu-compositing','--num-raster-threads=1','--enable-unsafe-swiftshader','--use-angle=swiftshader','--js-flags=--max-old-space-size=100 --max-semi-space-size=3 --optimize-for-size --expose-gc --no-concurrent-recompilation','about:blank']
 proc=subprocess.Popen(args,preexec_fn=lambda:(os.dup2(r1,3),os.dup2(w2,4),os.set_inheritable(3,True),os.set_inheritable(4,True)),close_fds=False,stderr=open('cdp.log','w'))
 os.close(w2);os.close(r1)
 sender=os.fdopen(w1,'wb');stream=os.fdopen(r2,'rb');current=b'';num=0
 target=send('Target.getTargets')['targetInfos'][0]['targetId']
 sid=send('Target.attachToTarget',dict(targetId=target,flatten=True))['sessionId']
 def call(method,**args):return send(method,args,sid)
 def ev(exp):
  a=call('Runtime.evaluate',expression=exp,returnByValue=True,awaitPromise=True)
  if 'exceptionDetails' in a:raise ValueError(str(a)[:600])
  return a['result'].get('value')
 call('Runtime.enable');call('Page.enable')
 call('Emulation.setDeviceMetricsOverride',width=740,height=640,deviceScaleFactor=1,mobile=False)
 call('Page.navigate',url=Path('Character-14.html').resolve().as_uri())
 for i in range(55):
  time.sleep(.3)
  try:
   if ev('!!window.study'):return call,ev
  except ValueError:pass
 raise RuntimeError(ev("document.querySelector('#status')?.innerText"))
def send(method,params={},sid=None):
 global current,num
 num+=1;o=dict(id=num,method=method,params=params)
 if sid:o['sessionId']=sid
 sender.write(json.dumps(o).encode()+b'\0');sender.flush()
 while True:
  while b'\0' not in current:
   chunk=stream.read1(1000000)
   if not chunk:raise RuntimeError(proc.poll())
   current+=chunk
  msg,current=current.split(b'\0',1)
  d=json.loads(msg)
  if d.get('id')==num:
   if 'error' in d:raise ValueError(d['error'])
   return d['result']
  if 'exceptionThrown' in d.get('method',''):print(str(d)[:550],flush=True)
def close():
 proc.terminate()
 try:proc.wait(timeout=3)
 except:proc.kill();proc.wait()
 td.cleanup()
