"""Mix the Survey project's existing audio for the rendered camera study."""
import ast
from pathlib import Path
import re
import subprocess
import sys
import numpy as np

here=Path(__file__).resolve().parent
rate=48000
def audio(name):
    pcm=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(here/'data'/name),'-ar',str(rate),'-ac','2','-f','f32le','-'])
    return np.frombuffer(pcm,'<f4').reshape(-1,2)
code=(here/'src/audio.js').read_text()
bank=ast.literal_eval(re.sub('([a-z]+):',r"'\1':",re.search('const sounds=(.+)',code)[1]))
fx=audio('effects.mp3')
hydra=len(sys.argv)>2 and sys.argv[2]=='hydra'
pilot=len(sys.argv)>2 and sys.argv[2]=='pilot'
boost=len(sys.argv)>2 and sys.argv[2]=='boost'
sunlight=len(sys.argv)>2 and sys.argv[2]=='sunlight'
webgpu=len(sys.argv)>2 and sys.argv[2]=='webgpu'
duration=18 if sunlight else 12 if boost else 16
start=35 if sunlight else 38 if boost or webgpu else 37 if hydra or pilot else 64
track=audio('score.mp3')[rate*start:rate*(start+duration)].copy()
assert len(track)==duration*rate
track*=1.32
events=[
 (.05,'lock',.18,.65),(1.72,'walk',.34,.78),(3.42,'lock',.22,1.11),
 (5.38,'jet',.78,.84),(6.27,'jet',.52,1.12),
 (8.78,'walk',.85,.73),(9.46,'hit',.42,.96),
 (10.86,'lock',.32,.61),(12.50,'shot',.91,.71),(12.64,'hit',.8,.86),
 (13.58,'burn',.55,1.68),(14.11,'jet',.32,1.09)]
if hydra:
    events=[
     (.15,'jet',.21,.71),(1.78,'walk',.27,.62),
     (3.24,'jet',.42,1.25),(4.25,'lock',.52,.87),(5.12,'lock',.36,1.76),
     (5.66,'walk',.59,.57),(7.18,'walk',.94,.71),(7.55,'hit',.36,.59),
     (8.63,'lock',.39,.49),(9.29,'jet',.23,.87),(10.28,'lock',.31,1.43),
     (11.71,'shot',.98,.61),(11.76,'hit',.88,.54),(12.67,'jet',.46,1.17),
     (13.48,'hit',1.02,.89),(14.63,'jet',.35,1.23),(14.87,'shot',.58,1.62),
     (15.02,'burn',.45,1.43)]
if pilot:
    # Input playback is muted during offline rendering. Restore the existing
    # effects around the gait, seat changes, cutter, boost and mortar impact.
    events=[(.08,'lock',.22,1.15),(2.83,'lock',.29,1.35),
            (5.48,'jet',.43,1.14),(7.32,'lock',.27,1.35),
            (8.59,'hit',.42,1.62),(9.44,'hit',.38,1.48),
            (10.06,'walk',.7,.65),(11.63,'lock',.36,1.07),
            (12.03,'lock',.34,.69),(13.03,'jet',.6,1.18),
            (13.80,'shot',.88,.71),(14.74,'hit',.83,.94),(15.12,'walk',.27,1.31)]
    for i in range(10):
        events.append((.22+.551*i,'walk',.36 if i<5 else .275,1.13))
    for t in [5.57,5.93,6.32,6.72,7.15,7.52,9.10,9.50,9.82,
              12.03,12.39,12.76,13.14,13.52,13.89,14.16]:
        events.append((t,'shot',.28,1.91))
if boost:
    events=[(.09,'walk',.52,.83),(.45,'jet',.48,.88),(1.52,'jet',.36,1.05),
            (2.27,'jet',.51,1.13),(2.46,'lock',.26,1.46),
            (3.84,'walk',.4,1.15),(4.04,'shot',.68,.62),
            (4.98,'hit',.44,1.08),(5.63,'walk',.28,1.05),
            (6.22,'walk',.28,1.16),(6.76,'walk',.32,1.1),
            (7.40,'lock',.25,1.1),(7.51,'walk',.46,.9),
            (8.64,'walk',.49,.85),(9.13,'jet',.68,.93),
            (10.34,'shot',.78,.71),(10.70,'hit',.92,.88),
            (10.84,'burn',.31,1.42),(11.27,'jet',.28,1.2)]
    for start in [2.25,8.55]:
        for i in range(6):
            events.append((start+.377*i,'shot',.31,1.94))
if sunlight:
    events=[]
    for cut in (0,6,12):
        for at,name,gain,speed in [
            (.04,'jet',.49,.83),(1.32,'jet',.51,1.07),(2.75,'lock',.25,1.46),
            (4.13,'walk',.4,1.15),(4.33,'shot',.68,.62),(5.27,'hit',.44,1.08),
            (5.92,'walk',.26,1.05)]:
            events.append((cut+at,name,gain,speed))
        for i in range(5):
            events.append((cut+2.918+.377*i,'shot',.31,1.94))
if webgpu:
    # Existing Survey cues cut to the director and 60 Hz pilot trace.
    events=[(.16,'lock',.21,.7),(2.25,'jet',.54,.84),(3.46,'jet',.29,1.13),
            (4.60,'walk',.77,.74),(5.25,'lock',.19,.87),(6.40,'shot',.66,.68),
            (6.91,'jet',.5,.88),(8.02,'jet',.36,1.05),(8.77,'jet',.51,1.13),
            (8.96,'lock',.26,1.46),(10.34,'walk',.4,1.15),(10.54,'shot',.68,.62),
            (11.48,'hit',.47,1.08),(12.13,'walk',.28,1.05),(12.72,'walk',.28,1.16),
            (13.25,'burn',.71,1.08)]
    for i in range(8):
        events.append((8.75+.377*i,'shot',.31,1.94))
for at,name,gain,speed in events:
    idx=int(at*rate)
    a,d=bank[name]
    n=min(len(track)-idx,int(d*rate/speed))
    j=np.arange(n)
    env=np.minimum(1,np.minimum(j/(rate*.025),(n-j)/(.38*n)))
    track[idx:idx+n]+=gain*2.1*env[:,None]*fx[(a*rate+j*speed).astype(int)]
clock=np.arange(len(track))/rate
track=np.tanh(track*1.25)*np.clip(np.minimum(clock/.24,(duration-clock)/.53),0,1)[:,None]
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-c:a','aac','-b:a','192k',sys.argv[1]],
               input=track.astype('<f4').tobytes(),check=True)
