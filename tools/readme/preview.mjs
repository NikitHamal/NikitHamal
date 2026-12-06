// usage: node preview.mjs out_dir file1.svg file2.svg ...   (renders PNG with sharp / librsvg)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/app/package.json');
const sharp = require('sharp');
const [out, ...files] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
for (const f of files) {
  const name = f.split('/').pop().replace('.svg', '.png');
  await sharp(f, { density: 72 }).png().toFile(out + '/' + name);
}
