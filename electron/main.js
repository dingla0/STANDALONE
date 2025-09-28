const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const DatabaseManager = require('./database');
const FileImporter = require('./fileImporter');
const isDev = process.env.NODE_ENV === 'development';

let mainWindow;
let databaseManager;
let fileImporter;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true,
      allowRunningInsecureContent: false,
      experimentalFeatures: false
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    show: false,
    titleBarStyle: 'default'
  });

  // Load the app
  if (isDev) {
    const devPort = process.env.VITE_DEV_SERVER_PORT || '5174';
    const devUrl = `http://localhost:${devPort}`;
    console.log(`Loading development URL: ${devUrl}`);
    console.log(`Environment variables:`, {
      NODE_ENV: process.env.NODE_ENV,
      VITE_DEV_SERVER_PORT: process.env.VITE_DEV_SERVER_PORT,
      isDev
    });

    mainWindow.loadURL(devUrl);
    // Open DevTools in development
    mainWindow.webContents.openDevTools();
  } else {
    console.log('Loading production build...');
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Prevent navigation to external websites
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);

    if (parsedUrl.origin !== 'http://localhost:5173' && !navigationUrl.startsWith('file://')) {
      event.preventDefault();
    }
  });
}

// Create application menu
function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Import CSV',
          accelerator: 'CmdOrCtrl+I',
          click: () => {
            mainWindow.webContents.send('menu-import-csv');
          }
        },
        {
          label: 'Export Data',
          accelerator: 'CmdOrCtrl+E',
          click: () => {
            mainWindow.webContents.send('menu-export-data');
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectall' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About Radio Control Desktop',
              message: 'Radio Control Desktop v1.0.0',
              detail: 'A standalone desktop application for managing radio equipment checkout/return operations.'
            });
          }
        }
      ]
    }
  ];

  if (process.platform === 'darwin') {
    template.unshift({
      label: app.getName(),
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    });
  }

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Initialize database and services
async function initializeServices() {
  try {
    databaseManager = new DatabaseManager();
    await databaseManager.initialize(app.getPath('userData'));

    fileImporter = new FileImporter(databaseManager);

    console.log('Services initialized successfully');
  } catch (error) {
    console.error('Failed to initialize services:', error);
    dialog.showErrorBox('Initialization Error', `Failed to initialize database: ${error.message}`);
  }
}

// App event handlers
app.whenReady().then(async () => {
  await initializeServices();
  createWindow();
  createMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers for file operations
ipcMain.handle('show-open-dialog', async (event, options) => {
  const result = await dialog.showOpenDialog(mainWindow, options);
  return result;
});

ipcMain.handle('show-save-dialog', async (event, options) => {
  const result = await dialog.showSaveDialog(mainWindow, options);
  return result;
});

ipcMain.handle('show-message-box', async (event, options) => {
  const result = await dialog.showMessageBox(mainWindow, options);
  return result;
});

// Handle barcode scanner permissions (no camera needed)
ipcMain.handle('get-barcode-capabilities', async () => {
  return {
    hasCamera: false,
    supportsBarcodeInput: true,
    supportsManualEntry: true
  };
});

// Handle app info
ipcMain.handle('get-app-info', () => {
  return {
    name: app.getName(),
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    platform: process.platform,
    arch: process.arch
  };
});

// Database operations
ipcMain.handle('db-query', async (event, sql, params) => {
  try {
    if (!databaseManager) {
      throw new Error('Database not initialized');
    }
    return databaseManager.query(sql, params);
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
});

ipcMain.handle('db-get-table-info', async (event, tableName) => {
  try {
    if (!databaseManager) {
      throw new Error('Database not initialized');
    }
    return databaseManager.getTableInfo(tableName);
  } catch (error) {
    console.error('Get table info error:', error);
    throw error;
  }
});

ipcMain.handle('db-get-row-count', async (event, tableName) => {
  try {
    if (!databaseManager) {
      throw new Error('Database not initialized');
    }
    return databaseManager.getRowCount(tableName);
  } catch (error) {
    console.error('Get row count error:', error);
    throw error;
  }
});

// File import operations
ipcMain.handle('import-file', async (event, filePath, options) => {
  try {
    console.log('🔍 Import request received (v2):', { filePath, options });

    if (!fileImporter) {
      throw new Error('File importer not initialized');
    }

    if (!databaseManager) {
      throw new Error('Database manager not initialized');
    }

    console.log('📁 Starting file import...');
    const result = await fileImporter.importFile(filePath, options);

    console.log('📊 Import result:', JSON.stringify(result, null, 2));

    return result;
  } catch (error) {
    console.error('❌ File import error:', error.message);
    console.error('Stack trace:', error.stack);
    throw error;
  }
});

ipcMain.handle('preview-file', async (event, filePath, options) => {
  try {
    if (!fileImporter) {
      throw new Error('File importer not initialized');
    }
    return await fileImporter.previewFile(filePath, options);
  } catch (error) {
    console.error('File preview error:', error);
    throw error;
  }
});

ipcMain.handle('get-file-info', async (event, filePath) => {
  try {
    if (!fileImporter) {
      throw new Error('File importer not initialized');
    }
    return await fileImporter.getFileInfo(filePath);
  } catch (error) {
    console.error('Get file info error:', error);
    throw error;
  }
});

// File selection dialogs
ipcMain.handle('select-import-file', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select File to Import',
      filters: [
        { name: 'Spreadsheet Files', extensions: ['xlsx', 'xls', 'csv'] },
        { name: 'Excel Files', extensions: ['xlsx', 'xls'] },
        { name: 'CSV Files', extensions: ['csv'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });

    return result;
  } catch (error) {
    console.error('File selection error:', error);
    throw error;
  }
});

// Export data operations
ipcMain.handle('export-data', async (event, tableName, filePath, format) => {
  try {
    if (!databaseManager) {
      throw new Error('Database not initialized');
    }

    // Get all data from table
    const data = databaseManager.query(`SELECT * FROM ${tableName}`);

    if (format === 'csv') {
      const Papa = require('papaparse');
      const csv = Papa.unparse(data);
      require('fs').writeFileSync(filePath, csv);
    } else if (format === 'xlsx') {
      const XLSX = require('xlsx');
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, tableName);
      XLSX.writeFile(wb, filePath);
    }

    return { success: true, recordCount: data.length };
  } catch (error) {
    console.error('Export data error:', error);
    throw error;
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});