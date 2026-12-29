set -eu
generate_column(){
 local phase=$1 title="$2" label="$3"
 convert -size 1088x78 xc:'#101a19' -gravity West -font DejaVu-Serif -fill '#fbecd7' -pointsize 40 -annotate +0+2 "$title" -gravity East -font DejaVu-Sans-Mono -fill '#F3C18E' -pointsize 25 -annotate +4+1 "$label TRIANGLES" header$phase.png
 convert header$phase.png '(' upper$phase.ppm -resize 1088x612 ')' '(' walk$phase.ppm -resize 1088x612 -background '#101a19' -splice 0x14 ')' '(' bench$phase.ppm -resize 1088x612 -background '#101a19' -splice 0x14 ')' -append -bordercolor '#101a19' -border 9x10 column$phase.png
}
generate_column 16 'Town 01D' '759,416'
generate_column 19 'Town 01E' '756,187'
convert column16.png column19.png +append -bordercolor '#101a19' -border 18x10 -quality 95 Town-01E.jpg
