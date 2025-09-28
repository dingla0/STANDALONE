# Prompt for Converting React Radio Control App to Standalone Executable

## Project Overview
Convert a React-based radio control management system into a standalone desktop application that can run as an executable (.exe) without requiring a web browser or internet connection. The app manages radio equipment checkout/return operations with barcode scanning capabilities.

## Current Application Details

### Technology Stack
- **Frontend**: React 18.2.0 with TypeScript
- **Build Tool**: Vite 7.1.7
- **Styling**: Tailwind CSS 3.4.1 + Flowbite React 0.7.2
- **Database**: Firebase Realtime Database
- **Barcode Scanning**: Quagga 0.12.1 + @use-symbology-scanner/react 1.0.3
- **Routing**: React Router DOM 6.22.3
- **Icons**: React Icons 5.0.1
- **Date Handling**: Moment.js 2.30.1
- **CSV Processing**: PapaParse 5.4.1

### Core Features
1. **Radio Checkout System**: Scan person ID and radio ID to check out radios
2. **Radio Return System**: Scan person ID and radio ID to return radios
3. **Real-time Dashboard**: View current active day, check-in/check-out counts
4. **Data Management**: Import CSV files, manage person data
5. **Barcode Scanning**: Support for both camera-based and manual input scanning
6. **Search & Filter**: Search through records by various fields
7. **Data Export**: View and manage radio assignment records

### Key Components
- `App.jsx`: Main application with Firebase setup and routing
- `BarcodeScanner.jsx`: Checkout functionality with barcode scanning
- `BarcodeScannerCheckOut.jsx`: Return functionality
- `Home.jsx`: Dashboard with real-time data display
- `Day.jsx`: Day management
- `SheedReader.jsx`: CSV import functionality
- `Scanner.jsx`: Barcode scanning component
- `ContexDevice.jsx`: Device context for mobile/desktop detection

## Conversion Requirements

### 1. Desktop Application Framework
**Recommended**: Use **Electron** for the desktop wrapper
- Provides native desktop experience
- Maintains existing React codebase
- Supports file system access
- Handles camera permissions for barcode scanning
- Cross-platform compatibility (Windows, macOS, Linux)

### 2. Database Migration
**Replace Firebase with local database**:
- **Option A**: SQLite with better-sqlite3 (recommended)
  - Lightweight, embedded database
  - No external dependencies
  - ACID compliance
  - Good performance for local apps
- **Option B**: IndexedDB (browser-based, simpler migration)
  - Built into Electron
  - No additional dependencies
  - Good for smaller datasets

### 3. Data Structure Migration
Convert Firebase structure to local database:

**Firebase Structure**:
```
/radios-control/
  ├── active-day: { day: number }
  ├── persons: { [personId]: { name, region, phone, room, language } }
  └── day_{dayNumber}: { [personId]: { id, name, region, phone, room, language, radio: { id, checkedInAt, checkedOutAt } } }
```

**SQLite Schema**:
```sql
CREATE TABLE persons (
  id TEXT PRIMARY KEY,
  name TEXT,
  region TEXT,
  phone TEXT,
  room TEXT,
  language TEXT
);

CREATE TABLE radio_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_id TEXT,
  radio_id TEXT,
  day_number INTEGER,
  checked_in_at TEXT,
  checked_out_at TEXT,
  FOREIGN KEY (person_id) REFERENCES persons(id)
);

CREATE TABLE app_settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
```

### 4. Camera Access for Barcode Scanning
- Configure Electron to request camera permissions
- Ensure barcode scanning works in desktop environment
- Handle camera initialization and error states
- Provide fallback manual input option

### 5. File System Access
- Enable CSV import/export functionality
- Store data files in user's Documents folder or app data directory
- Handle file permissions and error states

### 6. Offline Functionality
- Remove all Firebase dependencies
- Implement local data persistence
- Ensure app works completely offline
- Add data backup/restore functionality

## Implementation Steps

### Phase 1: Setup Electron Environment
1. Initialize Electron project structure
2. Configure main process and renderer process
3. Set up build pipeline for executable generation
4. Configure camera permissions and file system access

### Phase 2: Database Migration
1. Install and configure SQLite (better-sqlite3)
2. Create database schema and migration scripts
3. Implement data access layer to replace Firebase calls
4. Create data import/export utilities

### Phase 3: Component Updates
1. Replace Firebase imports with local database calls
2. Update data fetching logic in all components
3. Implement real-time updates using local state management
4. Update error handling for offline scenarios

### Phase 4: Desktop-Specific Features
1. Add menu bar and native desktop controls
2. Implement file dialogs for CSV import/export
3. Add system tray functionality
4. Configure auto-updater (optional)

### Phase 5: Build and Distribution
1. Configure Electron Builder for executable generation
2. Set up code signing (for Windows)
3. Create installer packages
4. Test on target platforms

## Technical Considerations

### Performance Optimizations
- Implement virtual scrolling for large datasets
- Add database indexing for search operations
- Optimize bundle size for faster startup

### Security
- Validate all input data
- Implement proper error handling
- Secure local data storage

### User Experience
- Maintain existing UI/UX design
- Add desktop-specific interactions (keyboard shortcuts, context menus)
- Implement proper loading states and error messages
- Add data backup/restore functionality

### Dependencies to Add
```json
{
  "electron": "^28.0.0",
  "electron-builder": "^24.0.0",
  "better-sqlite3": "^9.0.0",
  "electron-store": "^8.0.0"
}
```

### Dependencies to Remove
```json
{
  "firebase": "^12.3.0",
  "@firebase/auth": "^1.11.0",
  "@firebase/firestore": "^4.9.2",
  "@firebase/functions": "^0.13.1",
  "@firebase/storage": "^0.14.0"
}
```

## Expected Deliverables
1. Standalone executable (.exe for Windows)
2. Source code with Electron integration
3. Database migration scripts
4. Build configuration files
5. Documentation for deployment and usage
6. Installer package (optional)

## Success Criteria
- App runs as standalone executable without browser
- All existing functionality preserved
- Works completely offline
- Barcode scanning functional
- Data persists between sessions
- Performance comparable to web version
- Professional desktop application appearance

This conversion will transform your web-based radio management system into a robust desktop application suitable for deployment in environments without internet connectivity.

## Additional Notes

### Current Firebase Configuration
The app currently uses Firebase with the following environment variables:
- `VITE_APP_API_KEY`
- `VITE_APP_AUTH_DOMAIN`
- `VITE_APP_PROJECT_ID`
- `VITE_APP_STORAGE_BUCKET`
- `VITE_APP_MESSAGING_SENDER_ID`
- `VITE_APP_APP_ID`
- `VITE_APP_MEASUREMENT_ID`

These will need to be removed and replaced with local database configuration.

### Key Firebase Operations to Replace
1. `getDatabase()` - Replace with SQLite connection
2. `ref()` - Replace with SQL queries
3. `get()` - Replace with SELECT queries
4. `set()` - Replace with INSERT/UPDATE queries
5. `remove()` - Replace with DELETE queries
6. `onValue()` - Replace with local state management and polling
7. `off()` - Replace with cleanup functions

### Migration Strategy
1. **Data Export**: Create a script to export existing Firebase data to JSON/CSV
2. **Data Import**: Create import functionality to populate SQLite database
3. **Gradual Migration**: Implement both Firebase and SQLite support during transition
4. **Testing**: Thoroughly test all functionality with local database
5. **Cleanup**: Remove Firebase dependencies once migration is complete
