set -eu
python probe.py "$1" 'button:nth-of-type(2)' 'button:nth-of-type(1)'
