set -e
for i in $(seq 0 5 115); do
 node --max-old-space-size=144 --expose-gc orders.cjs "$i"
done
echo '120 mixed orders passed with 2520 simulated reopens.'
