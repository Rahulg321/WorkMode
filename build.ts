import { mkdir, copyFile, readFile, writeFile, access } from 'fs/promises';
import { constants } from 'fs';

async function copyFiles() {
  // Ensure dist directory exists
  await mkdir('dist', { recursive: true });
  await mkdir('dist/icons', { recursive: true });
  
  // Copy HTML files
  await copyFile('src/popup.html', 'dist/popup.html');
  await copyFile('src/options.html', 'dist/options.html');
  await copyFile('src/blocked.html', 'dist/blocked.html');
  
  // Copy CSS file
  await copyFile('src/styles.css', 'dist/styles.css');
  
  // Copy manifest (paths are already correct)
  await copyFile('manifest.json', 'dist/manifest.json');
  
  // Copy icons if they exist, otherwise create placeholder note
  const iconSizes = [16, 48, 128];
  let missingIcons = false;
  
  for (const size of iconSizes) {
    try {
      await access(`icons/icon${size}.png`, constants.F_OK);
      await copyFile(`icons/icon${size}.png`, `dist/icons/icon${size}.png`);
    } catch {
      missingIcons = true;
      console.warn(`⚠️  Warning: icons/icon${size}.png not found.`);
    }
  }
  
  if (missingIcons) {
    console.log('\n💡 Tip: Create icon files (icon16.png, icon48.png, icon128.png) in the icons/ folder');
    console.log('   The extension will work without icons, but Chrome will show a default icon.\n');
  }
  
  console.log('✅ Build complete! Extension files are in the dist/ directory.');
  console.log('\n📦 To load the extension in Chrome:');
  console.log('   1. Open Chrome and go to chrome://extensions/');
  console.log('   2. Enable "Developer mode" (toggle in top right)');
  console.log('   3. Click "Load unpacked"');
  console.log('   4. Select the dist/ folder\n');
}

copyFiles().catch(console.error);
