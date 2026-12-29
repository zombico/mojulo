set -eu
makePanel(){
 convert "$1.jpg" -resize "${2}x${3}^" -gravity center -extent "${2}x${3}" '(' -size "${2}x81" xc:'#0d141d' -font DejaVu-Sans-Mono -fill '#ffc282' -pointsize 19 -gravity west -annotate +2+0 "$4" -font DejaVu-Sans -pointsize 26 -fill '#e7ebed' -annotate +56+0 "$5" ')' -append -bordercolor '#0d141d' -border 9x3 "$1-panel.png"
}
makePanel before 708 398 '01' 'Original'
makePanel relit 708 398 '02' 'Relit · Same geometry'
makePanel Aphelion 708 398 '03' 'Sanded · Sunrise'
makePanel desk 1071 602 '04' 'Transit · Console detail'
makePanel night 1071 602 '05' 'Eclipse · Observation deck'
convert -size 2178x96 xc:'#0d141d' -font DejaVu-Sans -fill '#f7f2e9' -pointsize 38 -gravity west -annotate +9-6 'Aphelion Station' -gravity east -font DejaVu-Sans-Mono -fill '#9db1c6' -pointsize 21 -annotate +9-6 'MOJULO      /      VIRTUAL GPU      •      1228D' '(' before-panel.png relit-panel.png Aphelion-panel.png +append ')' '(' desk-panel.png night-panel.png +append ')' -append -bordercolor '#0d141d' -border 28x17 -sampling-factor 4:4:4 -quality 95 Aphelion-Study.jpg
convert Aphelion-Study.jpg -resize 1130x board.jpg
