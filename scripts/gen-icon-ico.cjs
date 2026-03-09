/**
 * build/icon.png → build/icon.ico (NSIS installer requires .ico)
 * Uses sharp to normalize PNG, then png-to-ico.
 */
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const pngPath = path.join(projectRoot, 'build', 'icon.png');
const icoPath = path.join(projectRoot, 'build', 'icon.ico');

if (!fs.existsSync(pngPath)) {
  console.warn('build/icon.png not found, skipping icon.ico generation.');
  process.exit(0);
}

async function run() {
  const sharp = require('sharp');
  const pngToIco = require('png-to-ico');
  const normalizedPng = path.join(projectRoot, 'build', 'icon_normalized.png');
  await sharp(pngPath)
    .ensureAlpha()
    .png()
    .toFile(normalizedPng);
  const buf = await pngToIco(normalizedPng);
  fs.writeFileSync(icoPath, buf);
  try { fs.unlinkSync(normalizedPng); } catch (_) {}
  console.log('Generated build/icon.ico for NSIS installer.');
}

run().catch((err) => {
  console.error('gen-icon-ico failed:', err.message);
  process.exit(1);
});
