set -eo pipefail
b=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
f=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
bar="pad=1920:694:0:72:color=0x102325,drawbox=x=958:y=72:w=4:h=540:color=0x102325:t=fill,drawtext=fontfile=$b:text='EARTH 09    /    Prescribed channel':fontsize=26:fontcolor=0xf6e8c8:x=25:y=21,drawtext=fontfile=$b:text='EARTH 10    /    Terrain-guided channel':fontsize=26:fontcolor=0x9fdfcb:x=986:y=21"
shots=('01    /    Above the valley' '02    /    Walking height' '03    /    Following the river' '04    /    Gravel and sedges')
notes=('Same 768 m study area and camera' 'Same ground coordinates near the original station' 'Each camera follows its own west bank' 'Each bank from 42 cm above the ground')
for i in {0..3};do
 when="between(n,$((i*150)),$((i*150+149)))"
 bar="$bar,drawtext=fontfile=$b:text='${shots[i]}':fontsize=25:fontcolor=0xf0cc8c:x=25:y=637:enable='$when',drawtext=fontfile=$f:text='${notes[i]}':fontsize=24:fontcolor=0xe9f5ef:x=w-tw-25:y=637:enable='$when'"
done
ffmpeg -loglevel error -y -i raw.mp4 -filter_threads 2 -vf "$bar" -threads 4 -preset veryfast -crf 16 -pix_fmt yuv420p -movflags +faststart Earth-10-Comparison.mp4
ffmpeg -loglevel error -y -i raw.mp4 -vf crop=960:540:960:0 -threads 4 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart Earth-10-River.mp4
