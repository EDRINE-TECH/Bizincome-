import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#22c55e" rx="112" />
  <path d="M160 352h64V160h-64v192zm96 0h64V224h-64v128zm96 0h64V288h-64v64z" fill="#ffffff" />
  <path d="M128 384h256v32H128z" fill="#ffffff" />
</svg>`;

const MASKABLE_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#22c55e" />
  <path d="M160 352h64V160h-64v192zm96 0h64V224h-64v128zm96 0h64V288h-64v64z" fill="#ffffff" />
  <path d="M128 384h256v32H128z" fill="#ffffff" />
</svg>`;

const publicDir = path.join(process.cwd(), 'public');

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Write the SVGs
fs.writeFileSync(path.join(publicDir, 'logo.svg'), SVG_CONTENT);
fs.writeFileSync(path.join(publicDir, 'maskable-logo.svg'), MASKABLE_SVG_CONTENT);

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const maskableSizes = [192, 512];

async function generate() {
  console.log('Generating standard icons...');
  for (const size of sizes) {
    await sharp(Buffer.from(SVG_CONTENT))
      .resize(size, size)
      .png()
      .toFile(path.join(publicDir, `icon-${size}x${size}.png`));
    console.log(`Created icon-${size}x${size}.png`);
  }

  console.log('Generating maskable icons...');
  for (const size of maskableSizes) {
    // Maskable icons usually need some padding for the safe zone, but our SVG is already centered.
    await sharp(Buffer.from(MASKABLE_SVG_CONTENT))
      .resize(size, size)
      .png()
      .toFile(path.join(publicDir, `maskable-icon-${size}x${size}.png`));
    console.log(`Created maskable-icon-${size}x${size}.png`);
  }

  // Favicon (just copy the 32x32 size for standard favicon, though standard supports ico. sharp can output png, we'll name it favicon.png though typically icon.svg is better)
  await sharp(Buffer.from(SVG_CONTENT))
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, `favicon-32x32.png`));
    
  await sharp(Buffer.from(SVG_CONTENT))
    .resize(16, 16)
    .png()
    .toFile(path.join(publicDir, `favicon-16x16.png`));

  // We can just create a basic favicon.ico by just renaming a png to ico just to satisfy the user if they strictly want favicon.ico. Actually sharp can just output a 32x32 png as favicon.png and we'll use that.
  fs.copyFileSync(path.join(publicDir, 'favicon-32x32.png'), path.join(publicDir, 'favicon.ico'));
  
  console.log('Done!');
}

generate().catch(console.error);
