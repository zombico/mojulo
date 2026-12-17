// Run against a baked lab. Set CHROME to a Chromium executable.
import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const args = process.argv.slice(3);
const browser = await puppeteer.launch({executablePath:process.env.CHROME, args});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const ready = () => page.waitForFunction(() => !document.getElementById('pause').disabled);
  const url = pathToFileURL(process.argv[2]).href;
  await page.goto(url);
  await ready();
  const status = () => page.$eval('#status', node => node.textContent);
  assert.equal(await page.$eval('#run', node => node.disabled),false,await status());
  await page.click('#pause');
  for (const preset of ['one','eight','fork']) {
    await page.select('#preset',preset);
    await ready();
  }
  for (let pass=0;pass<3;pass++) {
    if (pass) {
      await page.click('#flip');
      await ready();
    }
    await page.click('#run');
    await ready();
    const rows = await page.$$eval('#rows tr', list => list.map(row=>row.innerText));
    console.log(await status(),rows);
    assert.equal(rows.length,4);
    assert.match(await status(),/All samples agree/);
  }
  await page.evaluateOnNewDocument(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
  await page.reload();
  await ready();
  assert.match(await status(),/CPU reference in both panels/);
  assert.equal(await page.$eval('#run', node=>node.disabled),true);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
