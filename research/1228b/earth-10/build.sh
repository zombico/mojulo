set -eo pipefail
node survey.mjs
python3 bed.py
python3 drain.py
python3 maps.py
node validate.cjs
bash render.sh
bash export.sh
