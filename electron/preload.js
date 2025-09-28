const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),

  // Barcode scanner capabilities
  getBarcodeCapabilities: () => ipcRenderer.invoke('get-barcode-capabilities'),

  // App info
  getAppInfo: () => ipcRenderer.invoke('get-app-info'),

  // Menu events
  onMenuImportCSV: (callback) => ipcRenderer.on('menu-import-csv', callback),
  onMenuExportData: (callback) => ipcRenderer.on('menu-export-data', callback),

  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),

  // Platform detection
  platform: process.platform,
  isElectron: true
});

// Database API
contextBridge.exposeInMainWorld('databaseAPI', {
  query: (sql, params) => ipcRenderer.invoke('db-query', sql, params),
  getTableInfo: (tableName) => ipcRenderer.invoke('db-get-table-info', tableName),
  getRowCount: (tableName) => ipcRenderer.invoke('db-get-row-count', tableName)
});

// File import/export API
contextBridge.exposeInMainWorld('fileImportAPI', {
  // File selection
  selectImportFile: () => ipcRenderer.invoke('select-import-file'),

  // File info and preview
  getFileInfo: (filePath) => ipcRenderer.invoke('get-file-info', filePath),
  previewFile: (filePath, options) => ipcRenderer.invoke('preview-file', filePath, options),

  // Import operations
  importFile: (filePath, options) => ipcRenderer.invoke('import-file', filePath, options),

  // Export operations
  exportData: (tableName, filePath, format) => ipcRenderer.invoke('export-data', tableName, filePath, format)
});

// Security: Remove Node.js globals in renderer
delete window.require;
delete window.exports;
delete window.module;