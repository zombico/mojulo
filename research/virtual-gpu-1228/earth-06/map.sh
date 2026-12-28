set -eo pipefail
f=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
b="drawbox=x=0:y=0:w=1920:h=74:color=0x0e1921:t=fill,drawbox=x=0:y=614:w=1920:h=18:color=0x0e1921:t=fill,drawbox=x=720:y=632:w=1200:h=78:color=0x0e1921:t=fill,drawtext=fontfile=$f:text='EARTH 06    /    SATI':fontsize=25:fontcolor=white:x=30:y=23,drawtext=fontfile=$f:text='Where did the renderer look again?':fontsize=25:fontcolor=white:x=990:y=23,drawbox=x=958:y=74:w=4:h=540:color=0x0e1921:t=fill"
labels=('Rechecked' 'Kept without checking' 'Reassigned from memory')
cols=('0xf4ae50' '0x24b6aa' '0xb98fff')
xs=(845 1110 1500)
for i in {0..2};do
 x=${xs[i]}
 b="$b,drawbox=x=$x:y=659:w=24:h=24:color=${cols[i]}:t=fill,drawtext=fontfile=$f:text='${labels[i]}':fontsize=21:fontcolor=white:x=$((x+34)):y=658"
done
python3 map.py | ffmpeg -v error -y -i Earth-06-SATI.mp4 -f rawvideo -pix_fmt rgb24 -s 32x18 -framerate 30 -i - -filter_complex_threads 2 -filter_complex "[0:v]split=2[base][right];[right]crop=960:540:960:74,split=2[pic][shade];[1:v]scale=960:540:flags=neighbor,format=yuv420p[color];[shade][color]blend=all_expr='0.36*A+0.64*B'[map];[base][pic]overlay=0:74[one];[one][map]overlay=960:74,$b" -threads 2 -preset veryfast -tune zerolatency -crf 17 -pix_fmt yuv420p -movflags +faststart Earth-06-Witness.mp4
