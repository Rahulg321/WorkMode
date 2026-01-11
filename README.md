# Work Mode Chrome Extension

A Chrome extension that helps you stay focused by blocking distracting websites when work mode is enabled.

## Features

- 🚫 Block distracting websites (Instagram, Twitter, Facebook, and custom sites)
- 🔄 Quick toggle via extension popup
- ⚙️ Full options page to manage blocked sites
- ☁️ Settings sync across Chrome instances
- 🎨 Modern, clean UI

## Development

### Prerequisites

- Bun (or Node.js with npm/yarn)
- TypeScript 5+
- Chrome browser

### Setup

1. Install dependencies:
```bash
bun install
```

2. Build the extension:
```bash
bun run build
```

This will:
- Compile TypeScript files to JavaScript
- Copy HTML, CSS, and manifest files to the `dist/` directory
- Prepare the extension for loading

### Loading the Extension

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in the top right)
3. Click "Load unpacked"
4. Select the `dist/` folder from this project

### Development Workflow

- Make changes to files in the `src/` directory
- Run `bun run build` to rebuild
- Reload the extension in Chrome (click the refresh icon on the extension card)

For continuous development, you can use:
```bash
bun run watch
```
This will watch for changes and rebuild automatically.

## Usage

1. Click the extension icon in Chrome toolbar
2. Toggle "Work Mode" on/off
3. Click "Manage Sites" to add or remove blocked websites
4. When work mode is enabled, blocked sites will show a blocked page instead of loading

## Icons

The extension expects icon files in the `icons/` directory:
- `icon16.png` (16x16 pixels)
- `icon48.png` (48x48 pixels)
- `icon128.png` (128x128 pixels)

If icons are not present, Chrome will use a default extension icon. You can create your own icons or use an online icon generator.

## Project Structure

```
work-mode/
├── src/                 # Source files
│   ├── background.ts    # Service worker (blocking logic)
│   ├── content.ts       # Content script
│   ├── popup.html       # Popup UI
│   ├── popup.ts         # Popup logic
│   ├── options.html     # Options page UI
│   ├── options.ts       # Options page logic
│   ├── blocked.html     # Blocked page UI
│   ├── blocked.ts       # Blocked page logic
│   ├── types.ts         # TypeScript types
│   └── styles.css       # Shared styles
├── icons/               # Extension icons
├── dist/                # Built extension (generated)
├── manifest.json        # Extension manifest
├── tsconfig.json        # TypeScript configuration
└── package.json         # Project dependencies
```

## Default Blocked Sites

- instagram.com
- twitter.com
- x.com
- facebook.com

You can add or remove sites from the options page.
