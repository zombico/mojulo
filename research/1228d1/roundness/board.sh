set -eu
for i in 0 4 5;do
 case $i in
 0) title='40 sides · Flat';detail='ORIGINAL   /   2,864 TRIANGLES';;
 4) title='28 sides · Flat';detail='REDUCED   /   2,336 TRIANGLES';;
 5) title='28 sides · Smooth';detail='REDUCED   /   2,336 TRIANGLES';;
 esac
 convert -size 430x100 xc:'#101c20' -gravity northwest -font DejaVu-Serif -pointsize 33 -fill '#fff1d6' -annotate +19+10 "$title" -font DejaVu-Sans-Mono -pointsize 17 -fill '#eca961' -annotate +20+61 "$detail" '(' 0$i.ppm -crop 430x470+265+16 +repage ')' -append -bordercolor '#101c20' -border 5x8 part$i.png
done
convert part0.png part4.png part5.png +append -bordercolor '#101c20' -border 12x8 -quality 97 -sampling-factor 4:4:4 Roundness.jpg
