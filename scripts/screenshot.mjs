// Usage: node scripts/screenshot.mjs <name> <hash> [width height]  -> work/shots/<name>.png
import { chromium } from 'playwright-core';
const [name, hash = '', w = '1280', h = '800'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, hasTouch: +w < 600, isMobile: +w < 600 });
page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`http://localhost:${process.env.PORT || 5199}/#/${hash}`);
await page.waitForTimeout(3500);
await page.screenshot({ path: `work/shots/${name}.png` });
await browser.close();
