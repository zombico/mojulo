set -eu
python3 snap.py 1430 4 0 1 2 3
frame(){
 local number="$1" title="$2" size="$3" h="$4"
 convert -size "${size}x72" xc:'#0e151c' -font DejaVu-Sans-Mono -fill '#ffc77c' -pointsize 22 -gravity west -annotate +2+3 "0$((number+1))" -font DejaVu-Serif -pointsize 32 -fill '#f9f1e1' -annotate +56+1 "$title" '(' "show$number.jpg" -resize "${size}x${h}^" -gravity center -extent "${size}x${h}" ')' -append -bordercolor '#0e151c' -border 7x5 tile$number.png
}
frame 0 'The Sunken Choir' 1127 662
frame 4 'Aphelion Station' 1127 662
frame 1 'Northwatch Base' 747 440
frame 2 'East Freight' 747 440
frame 3 'Helix Institute' 747 440
convert '(' tile4.png tile0.png +append ')' '(' tile1.png tile2.png tile3.png +append ')' -background '#0e151c' -append -bordercolor '#0e151c' -border 20x14 -sampling-factor 4:4:4 -quality 95 Threshold.jpg
convert Threshold.jpg -resize 1080x preview.jpg
