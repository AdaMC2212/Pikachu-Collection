#!/usr/bin/env node
// Photo -> Tripo Model -> Cabinet shelf, for one Pikachu. Run from the repo root.
//
//   node .claude/skills/add-pikachu/driver.mjs new                      (photo folders with no Model yet)
//   node .claude/skills/add-pikachu/driver.mjs prep "<photos folder or name>" [slug]
//   <upload_grant JSON> | node .claude/skills/add-pikachu/driver.mjs upload <jpg>
//   node .claude/skills/add-pikachu/driver.mjs fetch <slug> <downloaded.glb>   (or: <signed GLB url> | ... fetch <slug>)
//   node .claude/skills/add-pikachu/driver.mjs shot <slug>
//   node .claude/skills/add-pikachu/driver.mjs check <slug>
//
// Signed URLs are only ever read from stdin and handed to curl through --config on stdin,
// so they never appear in argv, process listings or this script's output.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import net from 'node:net';

const [cmd, ...args] = process.argv.slice(2);
const die = (m) => { console.error('ERROR: ' + m); process.exit(1); };
const kb = (n) => `${Math.round(n / 1024)} KB`;
const readStdin = () => readFileSync(0, 'utf8').trim();
if (!existsSync('package.json') || !existsSync('content/pikachus')) die('run this from the repo root (the folder with package.json and content/pikachus)');

const slugOk = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s || '') || die(`slug must be kebab-case like "road-trip", got "${s}"`);
const storyPath = (slug) => `content/pikachus/${slug}.md`;

// "Prof. Willow" -> prof-willow, "Conductor " -> conductor: matches every existing photos/ folder to its slug.
const slugify = (name) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const photoDirs = () => (existsSync('photos') ? readdirSync('photos').filter((d) => !d.startsWith('.') && statSync(join('photos', d)).isDirectory()) : []);

// ---------- new: photo folders that have no shelf Model yet ----------
function listNew() {
  const fresh = photoDirs().filter((d) => !existsSync(`public/models/${slugify(d)}.glb`));
  if (!fresh.length) return console.log('No new Pikachus: every folder in photos/ already has public/models/<slug>.glb.');
  for (const d of fresh) {
    const n = readdirSync(join('photos', d)).filter((f) => /\.(heic|heif|jpe?g|png)$/i.test(f)).length;
    console.log(`NEW  "photos/${d}"  slug=${slugify(d)}  photos=${n}  story file: ${existsSync(storyPath(slugify(d))) ? 'yes' : 'no'}`);
  }
}

// ---------- prep: photos -> work/jpeg/<slug>/*.jpg, contact sheet, Story file ----------
async function prep(src, slugArg) {
  if (!src) die('usage: prep "<photos folder or name>" [slug]');
  let dir = src;
  if (!existsSync(dir)) {
    // Folder names are typed by hand and may carry a trailing space ("photos/Conductor ").
    const want = basename(src).trim().toLowerCase();
    const hit = photoDirs().find((d) => d.trim().toLowerCase() === want);
    if (!hit) die(`no folder "${src}" and nothing in photos/ named like "${want}". photos/ has: ${photoDirs().join(' | ')}`);
    dir = join('photos', hit);
  }
  const slug = slugArg || slugify(basename(dir));
  slugOk(slug);
  console.log(`slug: ${slug}`);
  const out = `work/jpeg/${slug}`;
  mkdirSync(out, { recursive: true });
  const photos = readdirSync(dir).filter((f) => /\.(heic|heif|jpe?g|png)$/i.test(f)).sort();
  const skipped = readdirSync(dir).filter((f) => !photos.includes(f) && !f.startsWith('.'));
  if (!photos.length) die(`no photos (HEIC/JPG/PNG) in "${dir}"`);
  const jpgs = [];
  for (const f of photos) {
    const dst = join(out, basename(f, extname(f)) + '.jpg');
    if (!existsSync(dst)) execFileSync('sips', ['-s', 'format', 'jpeg', '-Z', '2048', join(dir, f), '--out', dst], { stdio: 'ignore' });
    jpgs.push(dst);
  }
  const sharp = (await import('sharp')).default;
  console.log(`Photos from "${dir}" -> ${out}/`);
  for (const j of jpgs) {
    const m = await sharp(j).metadata();
    const [w, h] = (m.orientation ?? 1) >= 5 ? [m.height, m.width] : [m.width, m.height]; // EXIF-rotated iPhone shots
    console.log(`  ${j}  ${w}x${h}${h > w ? ' portrait' : ''}  size_bytes=${statSync(j).size}`);
  }
  if (skipped.length) console.log(`  not used (not a photo): ${skipped.join(', ')}`);
  if (jpgs.length > 1) {
    const W = 480, H = 640;
    const tiles = await Promise.all(jpgs.map(async (j, i) => {
      const label = Buffer.from(`<svg width="${W}" height="36"><rect width="100%" height="100%" fill="black"/><text x="8" y="26" font-size="22" fill="white" font-family="Helvetica">${basename(j)}</text></svg>`);
      const img = await sharp(j).rotate().resize(W, H, { fit: 'contain', background: '#222' }).composite([{ input: label, top: 0, left: 0 }]).jpeg().toBuffer();
      return { input: img, left: i * W, top: 0 };
    }));
    mkdirSync('work/sheets', { recursive: true });
    await sharp({ create: { width: W * jpgs.length, height: H, channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 80 }).toFile(`work/sheets/${slug}.jpg`);
    console.log(`  contact sheet: work/sheets/${slug}.jpg (look at it to pick the FRONT view)`);
  }

  // Story file. A file saved without ".md" is invisible to the site (happened with road-trip).
  const p = storyPath(slug);
  if (!existsSync(p) && existsSync(p.slice(0, -3))) { renameSync(p.slice(0, -3), p); console.log(`  renamed content/pikachus/${slug} -> ${p}`); }
  if (!existsSync(p)) {
    const name = basename(dir).trim();
    writeFileSync(p, `---\nname: ${name}\n# Real height in cm\nheight:\n# Date you got it, as YYYY-MM-DD (for example 2025-04-12)\ndateBought:\ndateAcquired:\nBoughtBy:\n# Where you got it (for example Pokemon Center Tokyo DX, Japan)\nplaceAcquired:\n# Leave lat and lng empty; they are filled in from the place\nlat:\nlng:\n---\n`);
    console.log(`  created ${p} (name: ${name}) - fill in the fields`);
  }
  storyReport(slug);
  // A renamed Pikachu often keeps its old plaque name inside the file (Rain or Shine -> Goomy).
  const plaque = readFileSync(p, 'utf8').match(/^name:\s*(.*)$/m)?.[1]?.trim() ?? '';
  if (plaque.toLowerCase() !== basename(dir).trim().toLowerCase()) console.log(`  WARNING: plaque name "${plaque}" differs from folder "${basename(dir).trim()}" - renamed? fix name: in ${p}`);
}

function storyReport(slug) {
  const p = storyPath(slug);
  if (!existsSync(p)) return console.log(`  Story file: MISSING ${p}`);
  const raw = readFileSync(p, 'utf8');
  const meta = Object.fromEntries(raw.split('\n').filter((l) => /^\w+:/.test(l)).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  const empty = ['name', 'height', 'dateBought', 'placeAcquired', 'lat', 'lng'].filter((k) => !meta[k]);
  const body = (raw.match(/^---\n[\s\S]*?\n---\n?([\s\S]*)$/)?.[1] ?? '').trim();
  console.log(`  Story file: ${p}  name="${meta.name ?? ''}"  ${empty.length ? 'EMPTY: ' + empty.join(', ') : 'all fields set'}  story text: ${body ? body.split(/\s+/).length + ' words' : 'none ("Story coming soon.")'}`);
}

// ---------- upload: PUT a JPEG to a Tripo upload grant (grant JSON on stdin) ----------
function upload(file) {
  if (!file || !existsSync(file)) die('usage: <grant JSON> | upload <jpg>');
  const j = JSON.parse(readStdin());
  const g = j.upload_grant ?? j;
  if (!g.upload_url || !g.object_key) die('stdin must be the tripo_create_image_upload_grant result (needs upload_grant.upload_url and object_key)');
  const h = g.required_headers ?? {};
  const size = statSync(file).size;
  if (h['Content-Length'] && +h['Content-Length'] !== size) die(`grant was made for ${h['Content-Length']} bytes but ${file} is ${size}; request a new grant with size_bytes=${size}`);
  const q = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const conf = [`url = "${q(g.upload_url)}"`, 'request = "PUT"', `upload-file = "${q(file)}"`, 'output = "/dev/null"', 'write-out = "%{http_code}"',
    ...Object.entries(h).filter(([k]) => k.toLowerCase() !== 'content-length').map(([k, v]) => `header = "${q(k)}: ${q(v)}"`)].join('\n');
  const r = spawnSync('curl', ['--disable', '--silent', '--show-error', '--config', '-'], { input: conf, encoding: 'utf8' });
  const code = r.stdout.trim();
  if (code !== '200') die(`upload failed: HTTP ${code} ${r.stderr.trim()} (grants expire after ~15 min; get a fresh one)`);
  console.log(`HTTP 200 - uploaded ${file} (${size} bytes). Use image_key: ${g.object_key}`);
}

// ---------- fetch: GLB (local file, or signed url on stdin) -> work/glb-raw/<slug>.glb -> public/models/<slug>.glb ----------
function fetchModel(slug, localFile) {
  slugOk(slug);
  mkdirSync('work/glb-raw', { recursive: true });
  const raw = `work/glb-raw/${slug}.glb`;
  if (localFile) {
    // A GLB the user downloaded from Tripo Studio themselves (e.g. ~/Downloads/....glb).
    if (!existsSync(localFile)) die(`no file ${localFile}`);
    if (localFile !== raw) writeFileSync(raw, readFileSync(localFile));
  } else {
    let input = readStdin();
    if (input.startsWith('{')) {
      const j = JSON.parse(input);
      input = j.model?.model_url ?? j.model_url ?? j.export?.download_url ?? j.download_url ??
        die('JSON on stdin has no model_url/download_url (tripo_get_model_asset stopped returning model_url in Dec 2026 - see SKILL.md)');
    }
    if (!/^https:\/\//.test(input)) die('stdin must be a signed https:// GLB url or Tripo JSON containing one; or pass a local .glb path as the 2nd argument');
    const r = spawnSync('curl', ['--disable', '--http2', '--fail', '--silent', '--show-error', '--output', raw, '--config', '-'], { input: `url = "${input.replace(/"/g, '\\"')}"\n`, encoding: 'utf8' });
    if (r.status !== 0) die(`download failed: ${r.stderr.trim()} (signed links expire; re-read the asset/export for a fresh one)`);
  }
  if (readFileSync(raw).subarray(0, 4).toString() !== 'glTF') die(`${raw} is not a GLB (first bytes: ${JSON.stringify(readFileSync(raw).subarray(0, 4).toString())})`);
  console.log(`raw model ${raw} (${kb(statSync(raw).size)})`);
  mkdirSync('public/models', { recursive: true });
  const dst = `public/models/${slug}.glb`;
  // Same settings as scripts/optimise-models.sh, for this one model only (~1M triangles -> ~60k, ~6 MB -> ~500 KB).
  const o = spawnSync('npx', ['gltf-transform', 'optimize', raw, dst, '--simplify', 'true', '--simplify-ratio', '0.06', '--simplify-error', '0.002',
    '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024'], { encoding: 'utf8' });
  if (o.status !== 0) die('gltf-transform failed:\n' + o.stdout + o.stderr);
  console.log(`optimised -> ${dst} (${kb(statSync(dst).size)})`);
}

// ---------- shot: fresh dev server, screenshot shelf + focus + 3 orbit angles ----------
const freePort = (p) => new Promise((res) => { const s = net.createServer().once('error', () => res(freePort(p + 1))).once('listening', () => s.close(() => res(p))).listen(p, '127.0.0.1'); });

async function shot(slug) {
  slugOk(slug);
  const port = await freePort(5300);
  // A fresh server is required: vite.config.ts lists public/models only at startup, so an already-running
  // dev server shows the new Pikachu as a placeholder. --bypass-lock lets it start next to the user's own server.
  const vite = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; vite.stdout.on('data', (d) => (log += d)); vite.stderr.on('data', (d) => (log += d));
  const stop = () => { try { process.kill(-vite.pid, 'SIGTERM'); } catch {} };
  process.on('exit', stop);
  const base = `http://localhost:${port}`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(base)).ok) break; } catch {}
    if (i > 60) { stop(); die('dev server did not start:\n' + log); }
    await new Promise((r) => setTimeout(r, 500));
  }
  const { chromium } = await import('playwright-core');
  const sharp = (await import('sharp')).default;
  // Real Chrome with Metal: headless WebGL without these flags renders a blank canvas on this Mac.
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; let glb = null;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', async (r) => { if (r.url().endsWith(`/models/${slug}.glb`)) glb = `${r.status()} ${kb((await r.body().catch(() => Buffer.alloc(0))).length)}`; });
  mkdirSync('work/shots', { recursive: true });
  await page.goto(`${base}/#/`);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `work/shots/${slug}-shelf.png` });
  await page.goto(`${base}/#/${slug}`);
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `work/shots/${slug}-focus.png` });
  const clip = { x: 140, y: 100, width: 600, height: 600 }, S = 420, tiles = [];
  for (let i = 0; i < 3; i++) {
    tiles.push({ input: await sharp(await page.screenshot({ clip })).resize(S, S).toBuffer(), left: i * S, top: 0 });
    await page.mouse.move(440, 400); await page.mouse.down(); await page.mouse.move(640, 400, { steps: 20 }); await page.mouse.up();
    await page.waitForTimeout(1400);
  }
  await sharp({ create: { width: S * 3, height: S, channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 82 }).toFile(`work/shots/${slug}-orbit.jpg`);
  const label = await page.evaluate(() => document.body.innerText.slice(0, 300));
  await browser.close();
  stop();
  console.log(`screenshots: work/shots/${slug}-shelf.png  work/shots/${slug}-focus.png  work/shots/${slug}-orbit.jpg`);
  console.log(`model request /models/${slug}.glb: ${glb ?? 'NOT REQUESTED (no public/models/' + slug + '.glb, or no content/pikachus/' + slug + '.md) - it will be a placeholder capsule'}`);
  console.log(`page text: ${label.replace(/\s+/g, ' ').slice(0, 200)}`);
  if (errors.length) console.log('page errors:\n  ' + errors.join('\n  '));
}

// ---------- check: what exists for this Pikachu ----------
function check(slug) {
  slugOk(slug);
  const row = (label, p) => console.log(`  ${existsSync(p) ? 'yes' : 'NO '}  ${label.padEnd(14)} ${p}${existsSync(p) && statSync(p).isFile() ? '  ' + kb(statSync(p).size) : ''}`);
  console.log(`${slug}:`);
  row('photos (jpeg)', `work/jpeg/${slug}`);
  row('raw model', `work/glb-raw/${slug}.glb`);
  row('shelf model', `public/models/${slug}.glb`);
  row('Story file', storyPath(slug));
  row('Story Video', `public/videos/${slug}.mp4`);
  storyReport(slug);
  const fix = readFileSync('src/modelFixes.ts', 'utf8').match(new RegExp(`['"]?${slug}['"]?:\\s*\\[[^\\]]*\\]`));
  console.log(`  tilt fix: ${fix ? fix[0] : 'none'}`);
  const st = spawnSync('git', ['status', '--short', '--', storyPath(slug), `public/models/${slug}.glb`, 'src/modelFixes.ts'], { encoding: 'utf8' }).stdout.trim();
  console.log(`  git: ${st ? '\n    ' + st.split('\n').join('\n    ') : 'nothing uncommitted for this Pikachu'}`);
}

const cmds = { new: listNew, prep: () => prep(args[0], args[1]), upload: () => upload(args[0]), fetch: () => fetchModel(args[0], args[1]), shot: () => shot(args[0]), check: () => check(args[0]) };
if (!cmds[cmd]) die('commands: new | prep "<photos folder>" [slug] | upload <jpg> (grant JSON on stdin) | fetch <slug> (model_url on stdin) | shot <slug> | check <slug>');
await cmds[cmd]();
