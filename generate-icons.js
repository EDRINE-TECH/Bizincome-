import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const PUBLIC_DIR = './public';

// Standard icons sizes to generate from icon.svg
const standardSizes = [72, 96, 128, 144, 152, 192, 384, 512];

// Maskable icons sizes to generate from icon.svg
const maskableSizes = [192, 512];

async function getIconBuffer() {
  const pngPath = path.join(PUBLIC_DIR, 'icon.png');
  const svgLogoPath = path.join(PUBLIC_DIR, 'logo.svg');
  const imageUrl = "https://ktkncciujquyzmlpugbg.supabase.co/storage/v1/object/public/app%20logo%20for%20download/icon%20(1).png";

  // Tier 1: Try local icon.png if it is valid (not Git LFS)
  if (fs.existsSync(pngPath)) {
    try {
      const localBuf = fs.readFileSync(pngPath);
      const isLfs = localBuf.toString('utf8', 0, 100).includes('version https://git-lfs');
      if (!isLfs) {
        await sharp(localBuf).metadata();
        console.log("🟢 Successfully verified local public/icon.png as the main source.");
        return localBuf;
      } else {
        console.log("ℹ️ Detected Git LFS pointer file for public/icon.png. Checking backup sources...");
      }
    } catch (e) {
      console.warn("⚠️ Local public/icon.png is invalid or corrupted:", e.message);
    }
  }

  // Tier 2: Try local public/logo.svg if present
  if (fs.existsSync(svgLogoPath)) {
    try {
      console.log("ℹ️ Found local public/logo.svg. Attempting to use it as a high-quality fallback...");
      const svgBuf = fs.readFileSync(svgLogoPath);
      await sharp(svgBuf).metadata();
      
      // Render logo.svg to public/icon.png to self-heal the file for future uses
      const pngFromSvg = await sharp(svgBuf).resize(512, 512).png().toBuffer();
      fs.writeFileSync(pngPath, pngFromSvg);
      console.log("🟢 Successfully rendered logo.svg to public/icon.png");
      return svgBuf;
    } catch (e) {
      console.warn("⚠️ Local public/logo.svg could not be parsed with sharp:", e.message);
    }
  }

  // Tier 3: Try to download fresh original from Supabase
  try {
    console.log(`🌐 Downloading original logo from: ${imageUrl}`);
    const res = await fetch(imageUrl);
    if (!res.ok) {
      throw new Error(`Server returned status ${res.status} (${res.statusText})`);
    }
    const arrayBuf = await res.arrayBuffer();
    const serverBuf = Buffer.from(arrayBuf);

    if (!fs.existsSync(PUBLIC_DIR)) {
      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    }

    // Verify downloaded buffer is a valid image format
    await sharp(serverBuf).metadata();
    fs.writeFileSync(pngPath, serverBuf);
    console.log(`🟢 Successfully downloaded, verified, and saved logo to ${pngPath}`);
    return serverBuf;
  } catch (err) {
    console.error("❌ Failed to resolve logo from Supabase server:", err.message);
  }

  // Tier 4: Indestructible inline SVG fallback matching Bizincome's financial nature and theme
  try {
    console.log("ℹ️ Activating indestructible inline SVG fallback...");
    const inlineSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
      <rect width="512" height="512" fill="#22c55e" rx="112" />
      <path d="M160 352h64V160h-64v192zm96 0h64V224h-64v128zm96 0h64V288h-64v64z" fill="#ffffff" />
      <path d="M128 384h256v32H128z" fill="#ffffff" />
    </svg>`;
    const fallbackBuf = Buffer.from(inlineSvg);
    await sharp(fallbackBuf).metadata();

    if (!fs.existsSync(PUBLIC_DIR)) {
      fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    }

    // Self-heal: Write PNG representation to disk
    const selfHealPng = await sharp(fallbackBuf).resize(512, 512).png().toBuffer();
    fs.writeFileSync(pngPath, selfHealPng);
    console.log(`🟢 Saved inline SVG rendering as PNG to ${pngPath}`);
    return fallbackBuf;
  } catch (fallbackErr) {
    console.error("❌ Indestructible inline logo fallback also failed:", fallbackErr.message);
    throw new Error("Unable to load any PWA logo assets. Asset generation failed.");
  }
}

async function generateAll() {
  console.log('🚀 Starting PWA assets generation using custom brand logo (icon.png)...');

  try {
    const iconBuffer = await getIconBuffer();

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
