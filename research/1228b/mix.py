import numpy as np, subprocess, pathlib, re, ast
# Match the short effects to the cues used for in-browser playback.
def decode(f):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',f,'-ac','2','-ar','48000','-f','f32le','-']),dtype=np.float32).reshape(-1,2)
timeline=pathlib.Path('src/audio.js').read_text()
cues=ast.literal_eval(re.search('const cues=(.+)',timeline)[1])
sounds=ast.literal_eval(re.sub('([a-z]+):',r"'\1':",re.search('const sounds=(.+)',timeline)[1]))
track=decode('data/score.mp3')*1.68
foley=decode('data/effects.mp3')
for row in cues:
 at,key,gain=row[:3]
 speed=row[3] if len(row)>3 else 1
 start,duration=sounds[key]
 t=np.arange(0,duration*48000-1,speed)
 x=t+start*48000
 src=foley[x.astype(int)]
 vol=np.minimum(np.minimum(1,t/640),np.maximum(0,(duration*48000-t)/(.38*duration*48000)))
 j=int(48000*at)
 track[j:j+len(t)]+=src*vol[:,None]*gain*2.13
track=np.tanh(track*1.25)
assert len(track)==48000*80
print('seconds',len(track)/48000,'peak',float(abs(track).max()),'rms',np.sqrt((track**2).mean()))
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','aac','-b:a','192k','mix.m4a'],input=track.astype('f4').tobytes(),check=True)
