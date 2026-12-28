set -eo pipefail
python3 transfer.py
bash make.sh
bash stages.sh
python3 measure.py
python3 viewer.py
node validate.cjs
bash export.sh
