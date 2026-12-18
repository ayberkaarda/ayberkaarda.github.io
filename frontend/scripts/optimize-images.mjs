// Converts the source screenshots (assets-src/projects) to WebP:
//   <name>.webp        1600 px wide (project page)
//   <name>-thumb.webp   720 px wide (home page list)
// and the animated demo recordings (assets-src/projects/demos/*.gif or animated *.webp) to:
//   demos/<name>.webp         animated, at most 1280 px wide (project page)
//   demos/<name>-poster.webp  first frame, shown when motion is reduced
// Output goes to public/projects; the sources are never published.
// Demos are skipped while their output is newer than the source; pass --force to redo them.
import { readdirSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const src = 'assets-src/projects';
const out = 'public/projects';
const demoSrc = join(src, 'demos');
const demoOut = join(out, 'demos');
const force = process.argv.includes('--force');
const kb = (file) => `${(statSync(file).size / 1024).toFixed(0)} KB`;
mkdirSync(out, { recursive: true });

for (const file of readdirSync(src)) {
  const { name, ext } = parse(file);
  if (!/\.(png|jpe?g)$/i.test(ext)) continue;
  const input = join(src, file);
  await sharp(input).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(out, `${name}.webp`));
  await sharp(input).resize({ width: 720, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(out, `${name}-thumb.webp`));
  console.log(name.padEnd(24), `${kb(input)} ->`, `${kb(join(out, `${name}.webp`))} / ${kb(join(out, `${name}-thumb.webp`))}`);
}

if (existsSync(demoSrc)) {
  mkdirSync(demoOut, { recursive: true });
  for (const file of readdirSync(demoSrc)) {
    const { name, ext } = parse(file);
    if (!['.gif', '.webp'].includes(ext.toLowerCase())) continue;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
      console.warn(`skipped demo ${file}: name must be kebab-case`);
      continue;
    }
    const input = join(demoSrc, file);
    const anim = join(demoOut, `${name}.webp`);
    const poster = join(demoOut, `${name}-poster.webp`);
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
