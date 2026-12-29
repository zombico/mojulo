set -eu
node --max-old-space-size=65 --max-semi-space-size=1 sweep.mjs
for i in 2 1 0;do
 node --max-old-space-size=96 --max-semi-space-size=2 audit.mjs "$i"
done
node -e "require('fs').writeFileSync('checks.json',JSON.stringify([2,1,0].flatMap(i=>require('./checks'+i+'.json')),null,2))"
