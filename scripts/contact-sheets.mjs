// Builds one labelled contact sheet per Pikachu from work/jpeg/<slug>/*.jpg
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const src = 'work/jpeg', out = 'work/sheets', W = 640, H = 480;
for (const slug of readdirSync(src)) {
  const files = readdirSync(join(src, slug)).filter(f => f.endsWith('.jpg')).sort();
  const tiles = await Promise.all(files.map(async (f, i) => {
    const label = Buffer.from(`<svg width="${W}" height="40"><rect width="100%" height="100%" fill="black"/><text x="8" y="28" font-size="24" fill="white" font-family="Helvetica">${f}</text></svg>`);
    const img = await sharp(join(src, slug, f)).rotate().resize(W, H, { fit: 'contain', background: '#222' }).composite([{ input: label, top: 0, left: 0 }]).jpeg().toBuffer();
    return { input: img, left: i * W, top: 0 };
  }));
  await sharp({ create: { width: W * files.length, height: H, channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 80 }).toFile(join(out, `${slug}.jpg`));
}
console.log('done');
