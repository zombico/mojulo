set -eo pipefail
node watershed.mjs
bash paint.sh
python3 film.py
python3 book.py
node validate.cjs
