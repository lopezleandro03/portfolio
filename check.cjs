const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve('dist/site');
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const route = new URL(req.url, 'http://localhost').pathname;
  const file = path.join(root, route, route.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return res.writeHead(404).end();
  }
  res.setHeader('Content-Type', mime[path.extname(file)]);
  fs.createReadStream(file).pipe(res);
});

async function check() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', res => { if (res.status() >= 400) errors.push(res.url()); });
    await page.route('https://**/*', route => route.abort());
    await page.goto(base);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('.roles article').count(), 6);
    assert.equal(await page.locator('.career-map span').count(), 3);
    assert.equal(await page.locator('.writing-list li').count(), 5);
    assert.ok(await page.evaluate(() => [...document.links].every(link =>
      !link.hash || link.origin !== location.origin || document.getElementById(link.hash.slice(1)))));
    const portrait = page.locator('.profile img');
    await portrait.evaluate(img => img.decode());
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 920 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.ok(await portrait.isVisible());
      const box = await portrait.boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height < 920);
    }
    assert.deepEqual(errors, []);
    console.log('Verified portrait, navigation, writing and career map at five widths.');
  } finally {
    await browser.close();
  }
}

check().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
