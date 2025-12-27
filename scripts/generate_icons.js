const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SOURCE_LOGO = path.join(__dirname, '../public/logo.png');
const ANDROID_RES = path.join(__dirname, '../android/app/src/main/res');

const WEB_ICONS = [
    { size: 16, name: 'favicon.ico' }, // Will need conversion, but png is ok for modern browsers if named favicon-16x16.png
    { size: 32, name: 'favicon-32x32.png' },
    { size: 192, name: 'android-chrome-192x192.png' },
    { size: 512, name: 'android-chrome-512x512.png' },
    { size: 180, name: 'apple-touch-icon.png' } // Usually 180x180
];

const ANDROID_ICONS = [
    { folder: 'mipmap-mdpi', size: 48 },
    { folder: 'mipmap-hdpi', size: 72 },
    { folder: 'mipmap-xhdpi', size: 96 },
    { folder: 'mipmap-xxhdpi', size: 144 },
    { folder: 'mipmap-xxxhdpi', size: 192 }
];

async function generate() {
    if (!fs.existsSync(SOURCE_LOGO)) {
        console.error('Source logo not found:', SOURCE_LOGO);
        process.exit(1);
    }

    console.log('Generating Web Icons...');
    for (const icon of WEB_ICONS) {
        const dest = path.join(__dirname, '../public', icon.name);
        if (icon.name.endsWith('.ico')) {
            // For simplicity, generate a small png or use simple rename if format requires, 
            // but 'sharp' supports png. Standard favicon.ico is multi-resource, complex.
            // We'll generate a 32x32 png and rename/use it or use favicons lib.
            // Here we skip real .ico generation and just make sure we have pngs.
            // Actually, modern sharp can output 'ico' if libvips supports it? Maybe not.
            // Let's just create 'favicon.ico' as a 32x32 png (browsers handle it often) or skip and rely on pngs.
            // Better: generate 'favicon.png'.
            await sharp(SOURCE_LOGO)
                .resize(32, 32)
                .toFile(dest.replace('.ico', '.png')); // fallback
        } else {
            await sharp(SOURCE_LOGO)
                .resize(icon.size, icon.size)
                .toFile(dest);
        }
        console.log(`Generated ${icon.name}`);
    }

    console.log('Generating Android Icons (ic_launcher)...');
    for (const icon of ANDROID_ICONS) {
        const dir = path.join(ANDROID_RES, icon.folder);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

        // Main Icon (ic_launcher.png)
        await sharp(SOURCE_LOGO)
            .resize(icon.size, icon.size)
            .toFile(path.join(dir, 'ic_launcher.png'));

        // Round Icon (ic_launcher_round.png)
        const roundBuffer = await sharp(SOURCE_LOGO)
            .resize(icon.size, icon.size)
            .composite([{
                input: Buffer.from(
                    `<svg><circle cx="${icon.size / 2}" cy="${icon.size / 2}" r="${icon.size / 2}" /></svg>`
                ),
                blend: 'dest-in'
            }])
            .toFormat('png')
            .toBuffer();

        await sharp(roundBuffer).toFile(path.join(dir, 'ic_launcher_round.png'));

        // Foreground (ic_launcher_foreground.png) - often used in adaptive
        // For simplicity, reusing main icon, but adaptive icons are complex (xml + foreground/background).
        // If we simply replace ic_launcher.png, it works for legacy.
        // For adaptive, we need to check if 'mipmap-anydpi-v26/ic_launcher.xml' exists.
        // If it exists, it points to 'ic_launcher_foreground'.
        await sharp(SOURCE_LOGO)
            .resize(Math.floor(icon.size * 108 / 48), Math.floor(icon.size * 108 / 48)) // Adaptive foreground is usually larger (108dp vs 48dp content)
            .toFile(path.join(dir, 'ic_launcher_foreground.png'));

        console.log(`Generated ${icon.folder}`);
    }
}

generate().catch(console.error);
