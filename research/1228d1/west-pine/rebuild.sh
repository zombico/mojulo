source config
python3 -m zipfile -e geometry.zip .
python3 prep.py
python3 refine.py
python3 relax.py
python3 compact.py
build render
for i in 16 19 20 17;do bash view "$i" 1280 720 16;done >stats.log 2>&1
python3 measure.py
python3 build.py
