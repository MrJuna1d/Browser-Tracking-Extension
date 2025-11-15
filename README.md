# Browser Testing & Recording Extension

A powerful Chrome/Firefox extension for recording and analyzing user interactions on web pages. Track clicks, inputs, navigation events, and capture screenshots automatically. Export your session data as JSON or PDF reports.

## Features

- **Automatic Screenshot Capture** - Captures screenshots on clicks, inputs, and navigation
- **Click Tracking** - Records all click events with coordinates and element information
- **⌨Input Tracking** - Tracks form inputs (excluding passwords for security)
- **Navigation Tracking** - Monitors page navigation and URL changes via History API
- **Deny List** - Block tracking on specific domains
- **PDF Export** - Generate professional PDF reports of your session
- **JSON Export** - Export raw data for further analysis
- **Privacy-First** - Password inputs are never recorded

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **Bun** (v1.0 or higher) - [Install](https://bun.sh/)
  ```bash
  curl -fsSL https://bun.sh/install | bash
  ```

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/MrJuna1d/Browser-Tracking.git
cd Browser-Tracking/browser-testing
```

### 2. Install Dependencies

```bash
bun install
```

This will install all required dependencies including:
- React & React DOM
- WXT (Web Extension Framework)
- jsPDF (for PDF generation)
- Vitest & Testing Libraries (for automated tests)

### 3. Development Mode

Run the extension in development mode with hot reload:

(To set up a custom browser you can follow the the WXT setup [here](https://wxt.dev/guide/essentials/config/browser-startup.html#disable-opening-browser))

```bash
# For Chrome
bun run dev

# For Firefox
bun run dev:firefox

```


This will:
- Start the WXT development server
- Watch for file changes
- Auto-reload the extension on changes
- Output build files to `.output/chrome-mv3` (or `firefox-mv3`)

### 4. Load Extension in Browser

#### Chrome/Edge:
1. Open `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `.output/chrome-mv3` folder

#### Firefox:
1. Open `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Navigate to `.output/firefox-mv3`
4. Select the `manifest.json` file

### Build the Extension

```bash
# For Chrome
bun run build

# For Firefox
bun run build:firefox
```
## Testing

The project includes an automated test suite with 54 tests.

### Run Tests

```bash
# Run all tests
bun test

# Run tests with UI
bun test:ui

# Run tests with coverage report
bun test:coverage
```

### Test Coverage

- **Event Creation Tests** (16 tests) - Click, input, navigation events
- **History API Tests** (11 tests) - pushState, replaceState, popstate
- **PDF Export Tests** (12 tests) - PDF generation, pagination, formatting
- **Message Passing Tests** (15 tests) - Chrome runtime messaging

## Usage Guide

### Starting a Recording Session

1. Click the extension icon in your browser toolbar
2. Click the **"Start Recording"** button
3. Navigate and interact with web pages as normal
4. All interactions will be tracked automatically

### Managing Deny List

**Block tracking on specific domains:**

1. Open the extension popup
2. Scroll to the "Deny List" section
3. Enter a domain (e.g., `example.com`)
4. Click "Add to Deny List"

**Remove domains:**
- Click the "Remove" button next to any domain in the list

### Exporting Data

#### Export as JSON
- Click **"Export JSON"** to download raw session data
- Includes timestamps, URLs, coordinates, and screenshot data
- Perfect for programmatic analysis

#### Export as PDF
- Click **"Export PDF"** to generate a formatted report
- Includes all events with screenshots
- Automatic pagination for large sessions
- Professional formatting with timestamps

### Clearing History

- Click **"Clear History"** to remove all recorded events
- This action cannot be undone

## Project Structure

```
browser-testing/
├── entrypoints/
│   ├── background.ts           # Background service worker
│   ├── content.ts             # Content script (injected into pages)
│   ├── popup/                 # Extension popup UI
│   │   ├── App.tsx           # Main popup component
│   │   ├── main.tsx          # Popup entry point
│   │   └── *.css             # Styles
│   ├── config/
│   │   └── constants.ts      # Configuration constants
│   ├── services/             # Background services
│   │   ├── screenshotService.ts
│   │   ├── storageService.ts
│   │   ├── denyListService.ts
│   │   └── tabTrackingService.ts
│   ├── tracking/             # Event tracking modules
│   │   ├── clickTracking.ts
│   │   ├── inputTracking.ts
│   │   └── navigationTracking.ts
│   ├── types/
│   │   └── index.ts          # TypeScript type definitions
│   └── utils/                # Shared utilities
│       ├── formatters.ts
│       └── elementHelpers.ts
├── tests/
│   ├── setup.ts              # Test configuration
│   ├── mocks/                # Test mocks
│   │   ├── chrome.ts         # Chrome API mocks
│   │   ├── screenshot.ts     # Screenshot mocks
│   │   ├── jspdf.ts         # PDF mocks
│   │   └── browser.ts       # Browser storage mocks
│   └── unit/                 # Unit tests
│       ├── events.test.ts
│       ├── history.test.ts
│       ├── exportToPDF.test.ts
│       └── messaging.test.ts
├── public/                   # Static assets
│   ├── icon/                # Extension icons
│   └── wxt.svg
├── package.json             # Dependencies and scripts
├── tsconfig.json           # TypeScript configuration
├── vitest.config.ts        # Test configuration
└── wxt.config.ts           # WXT configuration
```

## Configuration

### Constants (`entrypoints/config/constants.ts`)

Customize extension behavior by modifying:

```typescript
export const MAX_ENTRIES = 1000;        // Max events to store
export const SCREENSHOT_DELAY = 100;    // ms delay before screenshot
export const SCREENSHOT_FORMAT = 'png'; // Screenshot format
export const SCREENSHOT_QUALITY = 95;   // Screenshot quality (0-100)
```

### Storage Keys

The extension uses Chrome storage API with these keys:
- `navigationHistory` - Stores recorded events
- `isRecording` - Recording state
- `denyList` - Blocked domains

## Privacy & Security

- **Password Protection**: Password inputs (`type="password"`) are NEVER recorded
- **Local Storage**: All data is stored locally in your browser
- **No Tracking**: No data is sent to external servers
- **Deny List**: Block recording on sensitive domains
- **Open Source**: Full transparency - inspect the code yourself

## Available Scripts

```bash
# Development
bun run dev              # Start dev server for Chrome
bun run dev:firefox      # Start dev server for Firefox

# Building
bun run build            # Build for Chrome
bun run build:firefox    # Build for Firefox
bun run zip              # Create Chrome distribution zip
bun run zip:firefox      # Create Firefox distribution zip

# Testing
bun test                 # Run all tests
bun test:ui              # Run tests with UI
bun test:coverage        # Run tests with coverage report

# Other
bun run compile          # Type-check without building
```

## Troubleshooting

### Extension not loading
- Ensure you've run `bun run dev` or `bun run build`
- Check that you're loading the correct folder (`.output/chrome-mv3`)
- Look for errors in the browser's extension console

### Screenshots not capturing
- Check Chrome permissions in `chrome://extensions/`
- Ensure the site isn't in your deny list
- Verify the content script is injected (check DevTools → Sources)

### Tests failing
- Run `bun install` to ensure all dependencies are installed
- Clear test cache: `bunx vitest --clearCache`
- Check test output for specific error messages

### Build errors
- Delete `node_modules` and `bun.lockb`, then run `bun install`
- Ensure you're using Node.js v18+ and Bun v1.0+
- Check for TypeScript errors: `bun run compile`

## Tech Stack

- **Framework**: [WXT](https://wxt.dev/) - Modern web extension framework
- **UI**: [React 19](https://react.dev/) - UI library
- **Language**: [TypeScript](https://www.typescriptlang.org/) - Type safety
- **PDF Generation**: [jsPDF](https://github.com/parallax/jsPDF) - Client-side PDF creation
- **Testing**: [Vitest](https://vitest.dev/) - Fast unit test framework
- **Testing Library**: [@testing-library/react](https://testing-library.com/react) - React testing utilities
- **DOM Environment**: [happy-dom](https://github.com/capricorn86/happy-dom) - Lightweight DOM for testing
- **Package Manager**: [Bun](https://bun.sh/) - Fast all-in-one toolkit

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is open source and available under the [MIT License](LICENSE).

## Author

**MrJuna1d**
- GitHub: [@MrJuna1d](https://github.com/MrJuna1d)

## Acknowledgments

- Built with [WXT](https://wxt.dev/)
- Tested with [Vitest](https://vitest.dev/)

---

**⭐ If you find this project helpful, please consider giving it a star!**
