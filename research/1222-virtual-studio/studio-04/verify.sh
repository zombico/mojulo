set -eu
sha256sum -c inputs.sha
sha256sum -c outputs.sha
for d in prior/one/* prior/two/* bay elm ash oak; do bash test.sh "$d"; done
python panels.py
python actions.py
python check.py
python sheets.py
python scores.py
cat intro.html observations.html limits.html > findings.html
python package.py
node smoke.cjs
