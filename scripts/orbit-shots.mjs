// Usage: node scripts/orbit-shots.mjs <slug>  -> work/shots/<slug>-orbit-{0..3}.png (drags the model a quarter turn each time)
import { chromium } from 'playwright-core';
const slug = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`http://localhost:${process.env.PORT || 5199}/#/${slug}`);
await page.waitForTimeout(5000);
for (let i = 0; i < 4; i++) {
  await page.screenshot({ path: `work/shots/${slug}-orbit-${i}.png`, clip: { x: 140, y: 100, width: 600, height: 600 } });
  await page.mouse.move(440, 400);
  await page.mouse.down();
  await page.mouse.move(440 + 200, 400, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(1500);
}
await browser.close();
