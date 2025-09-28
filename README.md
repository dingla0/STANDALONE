# Radio Control Desktop

A standalone desktop application for managing radio equipment checkout/return operations with barcode scanning capabilities.

## Features

- **Radio Checkout System**: Scan person ID and radio ID to check out radios
- **Radio Return System**: Scan person ID and radio ID to return radios
- **Real-time Dashboard**: View current active day, check-in/check-out counts
- **Data Management**: Import CSV files, manage person data
- **Barcode Scanning**: Manual barcode input and scanning support (no camera required)
- **Search & Filter**: Search through records by various fields
- **Data Export**: View and manage radio assignment records
- **Offline Operation**: Works completely without internet connection

## Technology Stack

- **Frontend**: React 18.2.0 with TypeScript
- **Desktop Framework**: Electron 28.0.0
- **Build Tool**: Vite 7.1.7
- **Styling**: Tailwind CSS 3.4.1
- **Database**: SQLite with better-sqlite3 (replacing Firebase)
- **Barcode Scanning**: Quagga 0.12.1

## Development Setup

### Prerequisites

- Node.js 18 or higher
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start development server:
   ```bash
   npm run electron-dev
   ```

## Available Scripts

- `npm run dev` - Start Vite development server
- `npm run build` - Build the React app for production
- `npm run electron` - Start Electron (production mode)
- `npm run electron-dev` - Start Electron in development mode
- `npm run electron-build` - Build Electron app
- `npm run dist` - Create distributable packages

## Building for Distribution

### Windows (.exe)
```bash
npm run dist
```

This will create:
- `dist-electron/Radio Control Desktop Setup 1.0.0.exe` - NSIS installer
- `dist-electron/win-unpacked/` - Unpacked application

### macOS (.dmg)
```bash
npm run dist
```

### Linux (.AppImage)
```bash
npm run dist
```

## Project Structure

```
radio-control-desktop/
├── electron/                 # Electron main process files
│   ├── main.js              # Main Electron process
│   └── preload.js           # Preload script for secure communication
├── src/                     # React application source
│   ├── components/          # React components
│   ├── types/               # TypeScript type definitions
│   ├── App.tsx              # Main React component
│   └── main.tsx             # React entry point
├── assets/                  # Application icons and resources
├── database/                # SQLite database files
├── dist/                    # Built React application
├── dist-electron/           # Built Electron application
├── package.json             # Dependencies and scripts
├── vite.config.ts           # Vite configuration
├── electron-builder.json    # Electron Builder configuration
└── tsconfig.json            # TypeScript configuration
```

## Configuration

### Electron Builder

The application is configured to build for multiple platforms using Electron Builder. Configuration is in `electron-builder.json`.

### Vite

Vite is configured to work with Electron through `vite-plugin-electron`. See `vite.config.ts` for details.

## Security

The application implements Electron security best practices:
- Context isolation enabled
- Node integration disabled in renderer
- Preload script for secure API exposure
- Content Security Policy headers
- External link handling

## Database Migration

The application is configured to use SQLite instead of Firebase for offline operation. Database schema and migration scripts will be implemented in the next phase.

## Barcode Scanning

The application supports barcode scanning through manual input methods. No camera permissions are required as the system uses text-based barcode input and dedicated barcode scanning hardware/software integration.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is proprietary software for radio control management operations.