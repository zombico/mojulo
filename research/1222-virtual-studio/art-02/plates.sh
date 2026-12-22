set -e
sheet(){ montage "$1" "$2" "$3" -tile 1 -geometry 650x+0+5 -background '#202020' -quality 95 "$4"; }
sheet ref/C.png ref/A.png ref/B.png colour/bridge.jpg
sheet salt/art.png pine/art.png reed/art.png colour/tower.jpg
sheet ref/B.png ref/C.png ref/A.png /tmp/m1.png
sheet pine/art.png salt/art.png reed/art.png /tmp/m2.png
convert /tmp/m1.png -colorspace gray -quality 95 mono/bridge.jpg
convert /tmp/m2.png -colorspace gray -quality 95 mono/tower.jpg
sheet reed/art.png salt/art.png pine/art.png story/tower.jpg
