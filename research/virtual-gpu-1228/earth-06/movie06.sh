set -eo pipefail
bash ../earth-05/assets.sh
cat ../earth-05/base.cpp ../earth-05/close.h sati >earth.cpp
g++ -I../earth-05 -O3 -march=native -ffp-contract=off -fno-math-errno -std=c++17 -fopenmp earth.cpp -o earth
f=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
b=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
bar="scale=1920:558,pad=1920:710:0:74:color=0x0e1921,drawtext=fontfile=$b:text='BEFORE    /    Check every tile':fontsize=25:fontcolor=white:x=30:y=23,drawtext=fontfile=$b:text='AFTER    /    SATI selective checks':fontsize=25:fontcolor=white:x=990:y=23,drawbox=x=958:y=74:w=4:h=558:color=0x0e1921:t=fill"
names=('Glacial fjord' 'Sandstone canyon' 'Dune sea' 'Tropical archipelago' 'Forested floodplain' 'Volcanic caldera')
events=('Reverse sun' 'Raise river' 'Reverse sun' 'Raise sea' 'Remove trees' 'Lower lake')
for i in {0..5};do
 s=$((i*168))
 bar="$bar,drawtext=fontfile=$b:text='0$((i+1))   /   ${names[i]}':fontsize=25:fontcolor=0xF9D097:x=30:y=658:enable='between(n,$s,$((s+167)))',drawtext=fontfile=$b:text='${events[i]}':fontsize=23:fontcolor=white:x=520:y=658:enable='between(n,$((s+120)),$((s+143)))'"
done
bar="$bar,drawtext=fontfile=$f:text='Approach':fontsize=23:fontcolor=white:x=520:y=658:enable='lt(mod(n,168),120)',drawtext=fontfile=$f:text='Restore':fontsize=23:fontcolor=white:x=520:y=658:enable='gte(mod(n,168),144)',drawtext=fontfile=$f:text='1 296 gas per side':fontsize=22:fontcolor=white:x=762:y=658,drawbox=x=1000:y=659:w=24:h=24:color=0xf4ae50:t=fill,drawtext=fontfile=$f:text='Rechecked':fontsize=23:fontcolor=white:x=1035:y=658,drawbox=x=1310:y=659:w=24:h=24:color=0x2cb9a6:t=fill,drawtext=fontfile=$f:text='Inherited estimates':fontsize=23:fontcolor=white:x=1345:y=658"
./earth | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 2560x744 -framerate 30 -i - -vf "$bar" -c:v libx264 -threads 2 -tune zerolatency -filter_threads 2 -crf 16 -preset veryfast -pix_fmt yuv420p -movflags +faststart Earth-06-SATI.mp4
