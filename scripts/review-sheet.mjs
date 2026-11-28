// Usage: node scripts/review-sheet.mjs <slug>...  -> work/shots/review.jpg (front, side and back of each model)
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const slugs = process.argv.slice(2), S = 420, clip = { x: 140, y: 100, width: 600, height: 600 };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => console.log('page error:', e.message));
const tiles = [];
for (const [row, slug] of slugs.entries()) {
  await page.goto(`http://localhost:${process.env.PORT || 5199}/#/${slug}`);
  await page.reload();
  await page.waitForTimeout(4500);
  for (let i = 0; i < 3; i++) {
    const buf = await page.screenshot({ clip });
    tiles.push({ input: await sharp(buf).resize(S, S).toBuffer(), left: i * S, top: row * S });
    await page.mouse.move(440, 400);
    await page.mouse.down();
    await page.mouse.move(640, 400, { steps: 20 });
    await page.mouse.up();
    await page.waitForTimeout(1400);
  }
}
await sharp({ create: { width: S * 3, height: S * slugs.length, channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 82 }).toFile('work/shots/review.jpg');
await browser.close();
