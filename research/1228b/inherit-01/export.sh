set -eo pipefail
b=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
f=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
for run in main second;do
 target=Comparison;title='EARTH 10     /     Original reach'
 if [ "$run" = second ];then target=Transfer;title='TRANSFER     /     Changed relief';fi
 bar="pad=1920:694:0:72:color=0x102325,drawbox=x=958:y=72:w=4:h=540:color=0x102325:t=fill,drawtext=fontfile=$b:text='Before    /    Earth 10 renderer':fontsize=26:fontcolor=0xf6e8c8:x=25:y=21,drawtext=fontfile=$b:text='After    /    Consolidated renderer':fontsize=26:fontcolor=0x9fdfcb:x=986:y=21,drawtext=fontfile=$b:text='$title':fontsize=23:fontcolor=0xeccd90:x=26:y=638"
 shots=('01    /    Aerial survey' '02    /    Meadow at walking height' '03    /    Along the floodplain' '04    /    Near the ground')
 for i in {0..3};do
 when="between(n,$((i*150)),$((i*150+149)))"
 bar="$bar,drawtext=fontfile=$f:text='${shots[i]}':fontsize=24:fontcolor=0xe9f5ef:x=w-tw-25:y=637:enable='$when'"
 done
 ffmpeg -loglevel error -y -i "$run.mp4" -filter_threads 2 -vf "$bar" -threads 4 -preset veryfast -crf 16 -pix_fmt yuv420p -movflags +faststart "/mnt/data/Inheritance-01-$target.mp4"
done
ffmpeg -loglevel error -y -i main.mp4 -vf crop=960:540:960:0 -threads 4 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart /mnt/data/Inheritance-01-River.mp4
