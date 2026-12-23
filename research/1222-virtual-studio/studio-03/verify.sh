set -eu
sha256sum -c inputs.sha
sha256sum -c founders.sha
sha256sum -c successors.sha
for k in a b c; do
 cmp one/$k/bible.txt two/$k/bible.txt
 bash test.sh one/$k
 bash test.sh two/$k
done
python panels.py
python sheets.py
python package.py
node smoke.cjs
