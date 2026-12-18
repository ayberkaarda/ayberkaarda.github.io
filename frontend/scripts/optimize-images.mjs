// Converts the source screenshots (assets-src/projects) to WebP:
//   <name>.webp        1600 px wide (project page)
//   <name>-thumb.webp   720 px wide (home page list)
// and the animated demo recordings (assets-src/projects/demos/*.gif or animated *.webp) to:
//   demos/<name>.webp         animated, at most 1280 px wide (project page)
//   demos/<name>-poster.webp  first frame, shown when motion is reduced
// Output goes to public/projects; the sources are never published.
// Certificate badges (assets-src/certificates/*.png, as rendered on each issuer's
// verification page) go to public/certificates:
//   <name>-640.webp  640 px wide (wide screens and 2x displays)
//   <name>-320.webp  320 px wide
// Demos and badges are skipped while their output is newer than the source; pass --force to redo them.
import { readdirSync, mkdirSync, lstatSync, statSync, existsSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const src = 'assets-src/projects';
const out = 'public/projects';
const demoSrc = join(src, 'demos');
const demoOut = join(out, 'demos');
const force = process.argv.includes('--force');
const kb = (file) => `${(statSync(file).size / 1024).toFixed(0)} KB`;

function isLinked(path) {
  if (!lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) return false;
  console.warn(`skipped symlink ${path}`);
  return true;
}

if (isLinked('assets-src') || isLinked(src)) process.exit(0);

const demos = [];
const targets = new Map();
let hasClash = false;
if (!isLinked(demoSrc) && existsSync(demoSrc)) {
  for (const file of readdirSync(demoSrc)) {
    const { name, ext } = parse(file);
    if (!['.gif', '.webp'].includes(ext.toLowerCase())) continue;
    const input = join(demoSrc, file);
    if (isLinked(input) || !statSync(input).isFile()) continue;
    if (name.endsWith('-poster')) {
      console.error(`demo output clash: ${file} uses the reserved -poster suffix`);
      hasClash = true;
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
      console.warn(`skipped demo ${file}: name must be kebab-case`);
      continue;
    }
    const anim = join(demoOut, `${name}.webp`);
    const poster = join(demoOut, `${name}-poster.webp`);
    for (const target of [anim, poster]) {
      const source = targets.get(target);
      if (source !== undefined) {
        console.error(`demo output clash: ${source} and ${file} both produce ${target}`);
        hasClash = true;
      } else {
        targets.set(target, file);
      }
    }
    demos.push({ name, input, anim, poster });
  }
}
if (hasClash) process.exit(1);

if (isLinked('public') || isLinked(out)) process.exit(0);
mkdirSync(out, { recursive: true });

for (const file of readdirSync(src)) {
  const { name, ext } = parse(file);
  if (!/\.(png|jpe?g)$/i.test(ext)) continue;
  const input = join(src, file);
  const image = join(out, `${name}.webp`);
  const thumb = join(out, `${name}-thumb.webp`);
  if (isLinked(input) || !statSync(input).isFile() || isLinked(image) || isLinked(thumb)) continue;
  await sharp(input).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(image);
  await sharp(input).resize({ width: 720, withoutEnlargement: true }).webp({ quality: 78 }).toFile(thumb);
  console.log(name.padEnd(24), `${kb(input)} ->`, `${kb(image)} / ${kb(thumb)}`);
}

if (demos.length > 0 && !isLinked(demoOut)) {
  mkdirSync(demoOut, { recursive: true });
  for (const { name, input, anim, poster } of demos) {
    if (isLinked(anim) || isLinked(poster)) continue;
    const fresh = (f) => existsSync(f) && statSync(f).mtimeMs >= statSync(input).mtimeMs;
    if (!force && fresh(anim) && fresh(poster)) {
      console.log(`demos/${name}`.padEnd(24), 'up to date');
      continue;
    }
    // Local, trusted sources: long recordings exceed sharp's default pixel limit across frames.
    const open = (options) => sharp(input, { limitInputPixels: false, ...options });
    const resize = { width: 1280, withoutEnlargement: true };
    await open({ animated: true }).resize(resize).webp({ quality: 75, effort: 5, loop: 0 }).toFile(anim);
    await open({ pages: 1 }).resize(resize).webp({ quality: 82 }).toFile(poster);
    console.log(`demos/${name}`.padEnd(24), `${kb(input)} ->`, `${kb(anim)} / poster ${kb(poster)}`);
  }
}

const badgeSrc = 'assets-src/certificates';
const badgeOut = 'public/certificates';
if (!isLinked(badgeSrc) && existsSync(badgeSrc) && !isLinked(badgeOut)) {
  mkdirSync(badgeOut, { recursive: true });
  for (const file of readdirSync(badgeSrc)) {
    const { name, ext } = parse(file);
    if (!/\.(png|jpe?g|webp)$/i.test(ext)) continue;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
      console.warn(`skipped badge ${file}: name must be kebab-case`);
      continue;
    }
    const input = join(badgeSrc, file);
    if (isLinked(input) || !statSync(input).isFile()) continue;
    const sizes = [320, 640].map((width) => ({ width, file: join(badgeOut, `${name}-${width}.webp`) }));
    if (sizes.some(({ file }) => isLinked(file))) continue;
    const fresh = sizes.every(({ file }) => existsSync(file) && statSync(file).mtimeMs >= statSync(input).mtimeMs);
    if (!force && fresh) {
      console.log(`certificates/${name}`.padEnd(24), 'up to date');
      continue;
    }
    for (const { width, file } of sizes) {
      await sharp(input).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(file);
    }
    console.log(`certificates/${name}`.padEnd(24), `${kb(input)} ->`, sizes.map(({ file }) => kb(file)).join(' / '));
  }
}
