#!/usr/bin/env bash
# Take directories made by footfall.py, then a directory for finished films.
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT=$3
study=${4:-footfall}
case "$study" in
  footfall)
    original="1228b   /   ORIGINAL"; revision="1228b   /   FOOTFALL"
    title="Footfall"; take=The-Survey-Footfall; both=The-Survey-Comparison;;
  hydra)
    original="1228b   /   FOOTFALL"; revision="1228b   /   ROCK HYDRA"
    title="Rock Hydra"; take=Rock-Hydra; both=Rock-Hydra-Comparison;;
  *) exit 2;;
esac
mkdir -p "$OUT"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
for src in "$1" "$2"; do
  test -s "$src/f0000.jpg" && test -s "$src/f0383.jpg" || exit 1
done
python3 -B "$HERE/footfall-mix.py" "$TMP/flight.m4a" "$study"
common=(-hide_banner -loglevel error -nostdin -y -filter_threads 2 -filter_complex_threads 2)
enc=(-threads 4 -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:a copy -movflags +faststart)
ffmpeg "${common[@]}" -threads 2 -framerate 24 -i "$2/f%04d.jpg" -i "$TMP/flight.m4a" \
 -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=in:d=0.15,fade=t=out:st=15.68:d=0.32" \
 "${enc[@]}" -metadata title="The Survey • $title" "$OUT/$take.mp4"
font=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
test -s "$font"
pair="scale=1024:480:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709,setsar=1,format=yuv420p,pad=1024:528:0:48:0x0A101B"
ffmpeg "${common[@]}" -threads 2 -framerate 24 -i "$1/f%04d.jpg" -threads 2 -framerate 24 -i "$2/f%04d.jpg" \
 -i "$TMP/flight.m4a" -filter_complex "
 [0:v]$pair,drawbox=x=22:y=18:w=28:h=10:color=0xA0B3C2:t=fill,drawtext=fontfile=$font:text='$original':fontsize=17:fontcolor=0xDEDFE2:x=68:y=16,drawtext=fontfile=$font:text='THE SURVEY':fontsize=15:fontcolor=0x9BAABA:x=w-tw-24:y=17[left];
 [1:v]$pair,drawbox=x=22:y=18:w=28:h=10:color=0xFCA853:t=fill,drawtext=fontfile=$font:text='$revision':fontsize=17:fontcolor=0xFFD09C:x=68:y=16,drawtext=fontfile=$font:text='VIRTUAL GPU':fontsize=15:fontcolor=0xF9B76C:x=w-tw-24:y=17[right];
 [left][right]vstack=inputs=2[both]" -map "[both]" -map 2:a "${enc[@]}" \
 -metadata title="The Survey • Matched cameras" "$OUT/$both.mp4"
for movie in "$OUT/$take.mp4" "$OUT/$both.mp4"; do
 test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of default=nw=1:nk=1 "$movie")" = 384
done
