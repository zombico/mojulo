set -e
montage B/4-keep* C/6-keep* A/4-keep* -tile 1 -geometry 760x+0+4 -background black -quality 96 review/one.jpg
montage $(ls C/*keep*|tail -1) A/7-keep* B/7-keep* -tile 1 -geometry 760x+0+4 -background black -quality 96 review/two.jpg
cat B/log.jsonl C/log.jsonl A/log.jsonl > successor/trace.jsonl
