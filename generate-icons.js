import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const PUBLIC_DIR = './public';

// Standard icons sizes to generate from icon.svg
const standardSizes = [72, 96, 128, 144, 152, 192, 384, 512];

// Maskable icons sizes to generate from icon.svg
const maskableSizes = [192, 512];

async function generateAll() {
  console.log('🚀 Starting PWA assets generation using custom brand logo (icon.png)...');

  try {
    let iconBuffer;
    let sMode = "";

    const svgPath = path.join(PUBLIC_DIR, 'icon.svg');
    const pngPath = path.join(PUBLIC_DIR, 'icon.png');

    // Candidate 1: icon.svg (highly preferred for vector rendering and resolution scaling)
    if (fs.existsSync(svgPath)) {
      try {
        const buf = fs.readFileSync(svgPath);
        await sharp(buf).metadata();
        iconBuffer = buf;
        sMode = "public/icon.svg (SVG vector)";
        console.log("🟢 Successfully loaded public/icon.svg as vector source.");
      } catch (e) {
        console.warn("⚠️ Could not parse public/icon.svg with sharp:", e.message);
      }
    }

    // Candidate 2: icon.png (standard PNG fallback)
    if (!iconBuffer && fs.existsSync(pngPath)) {
      try {
        const buf = fs.readFileSync(pngPath);
        await sharp(buf).metadata();
        iconBuffer = buf;
        sMode = "public/icon.png (PNG image)";
        console.log("🟢 Successfully loaded public/icon.png as raster source.");
      } catch (e) {
        console.warn("⚠️ Could not parse public/icon.png with sharp:", e.message);
      }
    }

    // Candidate 3: Indestructible internal fallback SVG representing the beautiful standard brand logo
    if (!iconBuffer) {
      try {
        const buf = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="#000000">
          <path d="M480 224H32c-17.7 0-32-14.3-32-32s14.3-32 32-32h92.4c-15-4-26.6-15.1-31.5-30.8-.9-3 3.6-5.8 5.7-8.1 11.2-12.8 28-20.9 46.5-20.9h320c18.5 0 35.3 8.1 46.5 20.9 2.1 2.3 6.6 5.1 5.7 8.1-4.9 15.7-16.5 26.8-31.5 30.8H480c17.7 0 32 14.3 32 32s-14.3 32-32 32zm-32 32v192c0 17.7-14.3 32-32 32H96c-17.7 0-32-14.3-32-32V256h384zm-224 88c0-8.8-7.2-16-16-16H160c-8.8 0-16 7.2-16 16v48c0 8.8 7.2 16 16 16h48c8.8 0 16-7.2 16-16v-48z" fill="#2563eb" />
        </svg>`);
        await sharp(buf).metadata();
        iconBuffer = buf;
        sMode = "Default Inline Brand SVG";
        console.log("🟢 Successfully loaded default inline brand SVG.");
      } catch (e) {
        console.error("❌ Indestructible default inline brand SVG failed to load:", e.message);
        throw e;
      }
    }

    console.log(`✨ Selected source asset: ${sMode}`);

    // 1. Generate Standard Icons (preserving beautiful transparency)
    for (const size of standardSizes) {
      const destPath = path.join(PUBLIC_DIR, `icon-${size}x${size}.png`);
      console.log(`Generating standard icon: ${size}x${size} -> ${destPath}`);
      try {
        await sharp(iconBuffer)
          .resize(size, size)
          .png()
          .toFile(destPath);
      } catch (err) {
        console.error(`❌ Failed to write standard icon: ${size}x${size} -> ${destPath}`, err);
      }
    }

    // 2. Generate Maskable Icons (adding a flat high-contrast white background so they look outstanding on all platforms)
    for (const size of maskableSizes) {
      const destPath = path.join(PUBLIC_DIR, `maskable-icon-${size}x${size}.png`);
      console.log(`Generating maskable icon: ${size}x${size} -> ${destPath}`);
      
      try {
        // Compute the actual icon size within the maskable safe-zone (approx 70% of total size with padding)
        const paddingSize = Math.round(size * 0.70);
        const compositeIconBuffer = await sharp(iconBuffer)
          .resize(paddingSize, paddingSize)
          .png()
          .toBuffer();

        await sharp({
          create: {
            width: size,
            height: size,
            channels: 4,
            background: '#ffffff'
          }
        })
          .composite([{ input: compositeIconBuffer, gravity: 'center' }])
          .png()
          .toFile(destPath);
      } catch (err) {
        console.error(`❌ Failed to write maskable icon: ${size}x${size} -> ${destPath}`, err);
      }
    }

    // Also update favicon icons from the branding logo
    const fav16 = path.join(PUBLIC_DIR, 'favicon-16x16.png');
    console.log(`Generating favicon-16x16.png -> ${fav16}`);
    try {
      await sharp(iconBuffer).resize(16, 16).png().toFile(fav16);
    } catch (err) {
      console.error(`❌ Failed to write favicon-16x16.png`, err);
    }

    const fav32 = path.join(PUBLIC_DIR, 'favicon-32x32.png');
    console.log(`Generating favicon-32x32.png -> ${fav32}`);
    try {
      await sharp(iconBuffer).resize(32, 32).png().toFile(fav32);
    } catch (err) {
      console.error(`❌ Failed to write favicon-32x32.png`, err);
    }

    // 3. Generate Screenshots from SVGs if files are missing or we want to overwrite them
    const desktopPath = path.join(PUBLIC_DIR, 'screenshot-desktop.png');
    const mobilePath = path.join(PUBLIC_DIR, 'screenshot-mobile.png');

    // Create a beautiful modern dashboard preview mockup image
    console.log('Generating screenshot-desktop.png...');
    const desktopSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
        <rect width="1280" height="720" fill="#0f172a" />
        <circle cx="640" cy="220" r="100" fill="#2563eb" opacity="0.1" />
        <rect x="540" y="120" width="200" height="200" rx="40" fill="#2563eb" />
        <g transform="translate(575, 155) scale(0.25)" fill="#ffffff">
          <path d="M480 224H32c-17.7 0-32-14.3-32-32s14.3-32 32-32h92.4c-15-4-26.6-15.1-31.5-30.8-.9-3 3.6-5.8 5.7-8.1 11.2-12.8 28-20.9 46.5-20.9h320c18.5 0 35.3 8.1 46.5 20.9 2.1 2.3 6.6 5.1 5.7 8.1-4.9 15.7-16.5 26.8-31.5 30.8H480c17.7 0 32 14.3 32 32s-14.3 32-32 32zm-32 32v192c0 17.7-14.3 32-32 32H96c-17.7 0-32-14.3-32-32V256h384zm-224 88c0-8.8-7.2-16-16-16H160c-8.8 0-16 7.2-16 16v48c0 8.8 7.2 16 16 16h48c8.8 0 16-7.2 16-16v-48z" />
        </g>
        <text x="640" y="420" font-family="'Inter', sans-serif" font-size="48" font-weight="bold" fill="#ffffff" text-anchor="middle">Bizincome</text>
        <text x="640" y="470" font-family="'Inter', sans-serif" font-size="24" fill="#94a3b8" text-anchor="middle">Small Business Finance Tracker</text>
        <rect x="340" y="530" width="600" height="80" rx="16" fill="#1e293b" stroke="#334155" stroke-width="2" />
        <text x="640" y="578" font-family="'Inter', sans-serif" font-size="20" fill="#38bdf8" text-anchor="middle">⚡ Installed &amp; Running in Offline-Ready PWA Mode</text>
      </svg>
    `;

    await sharp(Buffer.from(desktopSvg))
      .png()
      .toFile(desktopPath);

    console.log('Generating screenshot-mobile.png...');
    const mobileSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280">
        <rect width="720" height="1280" fill="#0f172a" />
        <circle cx="360" cy="380" r="120" fill="#2563eb" opacity="0.1" />
        <rect x="260" y="280" width="200" height="200" rx="40" fill="#2563eb" />
        <g transform="translate(295, 315) scale(0.25)" fill="#ffffff">
          <path d="M480 224H32c-17.7 0-32-14.3-32-32s14.3-32 32-32h92.4c-15-4-26.6-15.1-31.5-30.8-.9-3 3.6-5.8 5.7-8.1 11.2-12.8 28-20.9 46.5-20.9h320c18.5 0 35.3 8.1 46.5 20.9 2.1 2.3 6.6 5.1 5.7 8.1-4.9 15.7-16.5 26.8-31.5 30.8H480c17.7 0 32 14.3 32 32s-14.3 32-32 32zm-32 32v192c0 17.7-14.3 32-32 32H96c-17.7 0-32-14.3-32-32V256h384zm-224 88c0-8.8-7.2-16-16-16H160c-8.8 0-16 7.2-16 16v48c0 8.8 7.2 16 16 16h48c8.8 0 16-7.2 16-16v-48z" />
        </g>
        <text x="360" y="600" font-family="'Inter', sans-serif" font-size="48" font-weight="bold" fill="#ffffff" text-anchor="middle">Bizincome</text>
        <text x="360" y="660" font-family="'Inter', sans-serif" font-size="22" fill="#94a3b8" text-anchor="middle">Finance Tracking PWA</text>
        <rect x="110" y="800" width="500" height="140" rx="20" fill="#1e293b" stroke="#334155" stroke-width="2" />
        <text x="360" y="860" font-family="'Inter', sans-serif" font-size="20" font-weight="bold" fill="#38bdf8" text-anchor="middle">OFFLINE-READY</text>
        <text x="360" y="900" font-family="'Inter', sans-serif" font-size="16" fill="#94a3b8" text-anchor="middle">Manage reports and sales on the go</text>
      </svg>
    `;

    await sharp(Buffer.from(mobileSvg))
      .png()
      .toFile(mobilePath);

    // 4. Update Service Worker Cache Name dynamically with timestamp
    const swPath = path.join(PUBLIC_DIR, 'sw.js');
    if (fs.existsSync(swPath)) {
      let content = fs.readFileSync(swPath, 'utf8');
      const timestamp = Date.now();
      const updatedContent = content.replace(
        /const CACHE_NAME = ['"][a-zA-Z0-9_-]+['"];/,
        `const CACHE_NAME = 'bizincome-cache-v${timestamp}';`
      );
      fs.writeFileSync(swPath, updatedContent, 'utf8');
      console.log(`⚡ Service Worker CACHE_NAME successfully updated dynamically to version: v${timestamp}`);
    } else {
      console.warn('⚠️ sw.js not found in public directory, skipping cache version update.');
    }

    console.log('✅ PWA asset generation complete and successful!');
  } catch (error) {
    console.error('❌ Failed to generate PWA assets:', error);
  }
}

generateAll();
