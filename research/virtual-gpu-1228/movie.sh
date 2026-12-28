set -e
args=()
for s in before after ref; do args+=(-f rawvideo -pixel_format rgb24 -s 640x360 -framerate 24 -i "$s.rgb"); done
bold=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
reg=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
ffmpeg -loglevel error -y "${args[@]}" -filter_complex "
[0:v][1:v][2:v]hstack=inputs=3,split=2[main][detail];
[detail]split=3[a][b][c];
[a]crop=320:152:80:79[a1];[b]crop=320:152:720:79[b1];[c]crop=320:152:1360:79[c1];
[a1][b1][c1]hstack=inputs=3,scale=1920:304:flags=neighbor[zoom];
[main]pad=1920:900:0:116:color=0x10191e[p];
[p][zoom]overlay=0:542:format=rgb,
drawtext=fontfile=$bold:text='MOJULO    /    VIRTUAL GPU 07    /    SUBPIXEL RECONSTRUCTION':fontcolor=0x76decc:fontsize=20:x=24:y=23,
drawtext=fontfile=$bold:text='Before   /   Single frame':fontcolor=white:fontsize=28:x=24:y=68,
drawtext=fontfile=$bold:text='After   /   Up to eight frames':fontcolor=white:fontsize=28:x=664:y=68,
drawtext=fontfile=$bold:text='Reference   /   Full resolution':fontcolor=white:fontsize=28:x=1304:y=68,
drawtext=fontfile=$reg:text='2× detail     •     Watch the railing edges and the seams between the boards.':fontcolor=0x76decc:fontsize=23:x=24:y=496,
drawbox=x=638:y=116:w=4:h=360:color=0x10191e:t=fill,drawbox=x=1278:y=116:w=4:h=360:color=0x10191e:t=fill,
drawbox=x=638:y=542:w=4:h=304:color=0x10191e:t=fill,drawbox=x=1278:y=542:w=4:h=304:color=0x10191e:t=fill,
drawtext=fontfile=$reg:text='57,600 fresh samples per frame':fontcolor=0xc9d6da:fontsize=21:x=24:y=863,
drawtext=fontfile=$reg:text='57,600 fresh samples per frame':fontcolor=0xc9d6da:fontsize=21:x=664:y=863,
drawtext=fontfile=$reg:text='230,400 fresh samples per frame':fontcolor=0xc9d6da:fontsize=21:x=1304:y=863,
format=yuv420p[out]" -map '[out]' -an -c:v libx264 -threads 4 -preset veryfast -crf 13 -movflags +faststart Shrine-07.mp4
