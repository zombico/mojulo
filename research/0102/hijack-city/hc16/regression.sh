set -e
for n in legacy south-test continuity rescue office-test restore storage-test;do
 node --max-old-space-size=330 "$n.cjs" > "logs/$n.log" 2>&1
 tail -1 "logs/$n.log"
done
bash orders.sh >logs/orders.log 2>&1
tail -1 logs/orders.log
