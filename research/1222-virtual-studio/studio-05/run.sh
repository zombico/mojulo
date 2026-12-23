set -eu
sha256sum -c frozen.sha
for mode in anonymous numbers stem ending; do
 node extract.cjs "$mode"
 python score.py "$mode"
done
