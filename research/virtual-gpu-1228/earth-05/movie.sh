set -eo pipefail
bash assets.sh
cat base.cpp close.h experiment >earth.cpp
g++ -O3 -march=native -ffp-contract=off -fno-math-errno -std=c++17 -fopenmp earth.cpp -o earth
f=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
b=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
bar="scale=1920:558,pad=1920:710:0:74:color=0x0e1921,drawtext=fontfile=$b:text='BEFORE    /    Uniform shading':fontsize=25:fontcolor=white:x=30:y=23,drawtext=fontfile=$b:text='AFTER    /    Adaptive allocation':fontsize=25:fontcolor=white:x=990:y=23,drawbox=x=958:y=74:w=4:h=558:color=0x0e1921:t=fill"
names=('Glacial fjord' 'Sandstone canyon' 'Dune sea' 'Tropical archipelago' 'Forested floodplain' 'Volcanic caldera')
for i in {0..5};do
 bar="$bar,drawtext=fontfile=$b:text='0$((i+1))   /   ${names[i]}':fontsize=25:fontcolor=0xF9D097:x=30:y=658:enable='between(n,$((i*120)),$((i*120+119)))'"
done
bar="$bar,drawtext=fontfile=$f:text='576 pages per side':fontsize=23:fontcolor=white:x=691:y=659"
labels=('Geometry' 'Shading' 'Dormant')
cols=('0xfab051' '0x34bba9' '0x637889')
for i in {0..2};do
 bar="$bar,drawbox=x=$((990+i*244)):y=659:w=24:h=24:color=${cols[i]}:t=fill,drawtext=fontfile=$f:text='${labels[i]}':fontsize=23:fontcolor=white:x=$((1026+i*244)):y=658"
done
./earth | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 2560x744 -framerate 30 -i - -vf "$bar" -c:v libx264 -threads 2 -tune zerolatency -filter_threads 2 -crf 16 -preset veryfast -pix_fmt yuv420p -movflags +faststart Earth-05.mp4
