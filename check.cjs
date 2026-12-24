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
    const toggle = page.locator('.theme-toggle');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.getByRole('button', { name: 'Switch to light mode' }).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await toggle.press('Enter');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await toggle.click();
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('.roles article').count(), 5);
    const cities = page.locator('.career-map button');
    assert.equal(await cities.count(), 3);
    await page.locator('#about img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    assert.equal(await page.locator('.writing-list li').count(), 5);
    assert.equal(await page.locator('.hero-links .button').getAttribute('href'), '#work');
    assert.ok(await page.locator('.projects article:first-child a').evaluate(
      a => a.href === 'https://deckio.art/' && a.target === '_blank'));
    assert.match(await page.locator('.writing-list li:first-child a').getAttribute('href'), /linkedin\.com\/pulse\/harnessing-team/);
    assert.ok(await page.evaluate(() => [...document.links].every(link =>
      !link.hash || link.origin !== location.origin || document.getElementById(link.hash.slice(1)))));
    const portrait = page.locator('.profile img');
    await portrait.evaluate(img => img.decode());
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 920 });
      await toggle.click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await toggle.click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.ok(await portrait.isVisible());
      assert.equal(await page.locator('.hero-art text:visible').count(), 6);
      const box = await portrait.boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height < 920);
      for (const city of await cities.all()) {
        await city.hover();
        const tip = page.locator('[role=tooltip]:visible');
        await tip.waitFor();
        assert.equal(await tip.getAttribute('id'), await city.getAttribute('aria-describedby'));
        const bounds = await tip.boundingBox();
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
        await page.keyboard.press('Escape');
        assert.equal(await tip.count(), 0);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    await cities.first().focus();
    await page.keyboard.press('Tab');
    await page.locator('#houston').waitFor();
    const mobile = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
    await mobile.route('https://**/*', route => route.abort());
    await mobile.goto(base);
    const initialTheme = await mobile.locator('html').getAttribute('data-theme');
    await mobile.locator('.theme-toggle').tap();
    assert.notEqual(await mobile.locator('html').getAttribute('data-theme'), initialTheme);
    await mobile.locator('.netherlands').tap();
    await mobile.locator('#amsterdam').waitFor({ timeout: 3000 });
    await mobile.locator('.netherlands').tap();
    assert.ok(await mobile.locator('#amsterdam').isHidden());
    assert.deepEqual(errors, []);
    console.log('Verified theme detection and persistence, keyboard and touch controls, layout and career map.');
  } finally {
    await browser.close();
  }
}

check().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
