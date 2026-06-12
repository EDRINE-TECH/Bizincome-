import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const PUBLIC_DIR = './public';

// Standard icons sizes to generate from logo.svg
const standardSizes = [72, 96, 128, 144, 152, 192, 384, 512];

// Maskable icons sizes to generate from maskable-logo.svg
const maskableSizes = [192, 512];

async function generateAll() {
  console.log('🚀 Starting PWA assets generation...');

  try {
    // 1. Generate Standard Icons
    const logoSvgPath = path.join(PUBLIC_DIR, 'logo.svg');
    if (fs.existsSync(logoSvgPath)) {
      for (const size of standardSizes) {
        const destPath = path.join(PUBLIC_DIR, `icon-${size}x${size}.png`);
        console.log(`Generating standard icon: ${size}x${size} -> ${destPath}`);
        await sharp(logoSvgPath)
          .resize(size, size)
          .png()
          .toFile(destPath);
      }
    } else {
      console.warn('⚠️ logo.svg not found, skipping standard icons generation.');
    }

    // 2. Generate Maskable Icons
    const maskableSvgPath = path.join(PUBLIC_DIR, 'maskable-logo.svg');
    if (fs.existsSync(maskableSvgPath)) {
      for (const size of maskableSizes) {
        const destPath = path.join(PUBLIC_DIR, `maskable-icon-${size}x${size}.png`);
        console.log(`Generating maskable icon: ${size}x${size} -> ${destPath}`);
        await sharp(maskableSvgPath)
          .resize(size, size)
          .png()
          .toFile(destPath);
      }
    } else {
      console.warn('⚠️ maskable-logo.svg not found, skipping maskable icons generation.');
    }

    // 3. Generate Screenshots from SVGs if files are missing or we want to overwrite them
    // Let's generate nice 1280x720 and 720x1280 mockups so we do not hit image download errors!
    const desktopPath = path.join(PUBLIC_DIR, 'screenshot-desktop.png');
    const mobilePath = path.join(PUBLIC_DIR, 'screenshot-mobile.png');

    // Create a beautiful modern dashboard preview mockup image
    console.log('Generating screenshot-desktop.png...');
    // Create an SVG buffer for desktop preview
    const desktopSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
        <rect width="1280" height="720" fill="#0f172a" />
        <circle cx="640" cy="220" r="100" fill="#22c55e" opacity="0.1" />
        <rect x="540" y="120" width="200" height="200" rx="40" fill="#22c55e" />
        <path d="M590 240h40V140h-40v100zm60 0h40V180h-40v60zm60 0h40V200h-40v40z" fill="#ffffff" />
        <path d="M560 260h160v20H560z" fill="#ffffff" />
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
    // Create an SVG buffer for mobile preview
    const mobileSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280">
        <rect width="720" height="1280" fill="#0f172a" />
        <circle cx="360" cy="380" r="120" fill="#22c55e" opacity="0.1" />
        <rect x="260" y="280" width="200" height="200" rx="40" fill="#22c55e" />
        <path d="M310 400h40V300h-40v100zm60 0h40V340h-40v60zm60 0h40V360h-40v40z" fill="#ffffff" />
        <path d="M280 420h160v20H280z" fill="#ffffff" />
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

    console.log('✅ PWA asset generation complete and successful!');
  } catch (error) {
    console.error('❌ Failed to generate PWA assets:', error);
  }
}

generateAll();
