const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve('dist');
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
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
    for (const route of ['/', '/a/', '/b/', '/compare/']) {
      await page.goto(base + route);
      assert.equal(await page.locator('h1').count(), 1);
      assert.ok(await page.evaluate(() => [...document.links].every(link =>
        !link.hash || link.origin !== location.origin || document.getElementById(link.hash.slice(1)))));
      for (const width of [1440, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 920 });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, route + ' overflow');
        if (process.env.PREVIEW && [1440, 390].includes(width)) {
          await page.screenshot({ path: path.join(process.env.PREVIEW, (route.split('/')[1] || 'home') + width + '.png') });
        }
      }
      if (route === '/compare/') {
        assert.equal(page.frames().length, 3);
        continue;
      }
      assert.equal(await page.locator('.roles article').count(), 6);
      assert.equal(await page.locator('.career-map span').count(), 3);
      assert.equal(await page.locator('.writing-list li').count(), 5);
      if (route === '/') continue;
      assert.ok(await page.locator('.opening, .author').first().isVisible());
      assert.ok(await page.locator('img').evaluate(img => img.naturalWidth > 0));
      await page.locator('.primary').click();
      assert.equal(new URL(page.url()).hash, route === '/a/' ? '#work' : '#production');
      for (const summary of await page.locator('summary').all()) await summary.click();
      assert.equal(await page.locator('details[open]').count(), 3);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    }
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    await page.addInitScript(() => {
      if (location.pathname === '/test/') Math.random = () => Number(location.hash.slice(1));
    });
    for (const random of [0.2, 0.8]) {
      await page.evaluate(() => localStorage.clear());
      await page.goto(base + '/test/#' + random, { waitUntil: 'commit' });
      await page.waitForURL(base + (random < 0.5 ? '/a/?study' : '/b/?study'));
      await page.locator('#production summary').click();
      await page.waitForFunction(() => localStorage.getItem('portfolio-study-v1')?.includes('Five days'));
      await page.goto(base + '/compare/');
      await page.waitForFunction(() => document.querySelector('output')?.textContent.includes('Five days'));
    }
    assert.deepEqual(errors, []);
    console.log('Validated homepage, themes, case studies, review and both test assignments.');
  } finally {
    await browser.close();
  }
}

check().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
