set -eo pipefail
f=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
b=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
bar="[0:v][1:v]hstack,pad=1920:668:0:64:color=0x121b1b,drawbox=x=959:y=64:w=2:h=540:color=0x121b1b:t=fill,drawtext=fontfile=$b:text='BEFORE    /    Starting ground':fontsize=24:fontcolor=0xd7dfd8:x=32:y=19,drawtext=fontfile=$b:text='AFTER    /    Traces of the event':fontsize=24:fontcolor=0xf8d69a:x=992:y=19"
names=('Fjord    /    A fallen limb catches autumn litter' 'Canyon    /    Runoff cuts a channel through grit' 'Dunes    /    Sand gathers behind stones' 'Island    /    The tide leaves a line of shells' 'Floodplain    /    Retreating water leaves cracked silt' 'Caldera    /    Plants take hold in sheltered pockets')
for i in {0..5};do
 bar="$bar,drawtext=fontfile=$b:text='${names[i]}':fontsize=23:fontcolor=0xf8d69a:x=32:y=623:enable='between(n,$((150*i)),$((150*i+149)))'"
done
bar="$bar,drawtext=fontfile=$f:text='EARTH 08    /    The History of a Place':fontsize=22:fontcolor=0xced9cf:x=w-tw-32:y=624"
ffmpeg -loglevel error -y -i take0.mp4 -i take1.mp4 -filter_complex_threads 2 -filter_complex "$bar" -threads 3 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart Earth-08-Comparison.mp4
cp take1.mp4 Earth-08-History.mp4
ffmpeg -loglevel error -y -i take1.mp4 -vf "select='eq(mod(n,150),7)+eq(mod(n,150),141)',tile=2x6:padding=4:color=0x121b1b" -frames:v 1 -q:v 2 Earth-08-Plate.jpg
