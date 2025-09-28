export interface ElectronAPI {
  // File operations
  showOpenDialog: (options: Electron.OpenDialogOptions) => Promise<Electron.OpenDialogReturnValue>;
  showSaveDialog: (options: Electron.SaveDialogOptions) => Promise<Electron.SaveDialogReturnValue>;
  showMessageBox: (options: Electron.MessageBoxOptions) => Promise<Electron.MessageBoxReturnValue>;

  // Barcode scanner capabilities
  getBarcodeCapabilities: () => Promise<{
    hasCamera: boolean;
    supportsBarcodeInput: boolean;
    supportsManualEntry: boolean;
  }>;

  // App info
  getAppInfo: () => Promise<{
    name: string;
    version: string;
    isPackaged: boolean;
    platform: string;
    arch: string;
  }>;

  // Menu events
  onMenuImportCSV: (callback: () => void) => void;
  onMenuExportData: (callback: () => void) => void;

  // Remove listeners
  removeAllListeners: (channel: string) => void;

  // Platform detection
  platform: string;
  isElectron: boolean;
}

export interface DatabaseAPI {
  query: (sql: string, params?: any[]) => Promise<any>;
  getTableInfo: (tableName: string) => Promise<any[]>;
  getRowCount: (tableName: string) => Promise<number>;
}

export interface FileImportAPI {
  // File selection
  selectImportFile: () => Promise<Electron.OpenDialogReturnValue>;

  // File info and preview
  getFileInfo: (filePath: string) => Promise<{
    filename: string;
    extension: string;
    size: number;
    modified: Date;
    supported: boolean;
    sheets?: string[];
    defaultSheet?: string;
  }>;
  previewFile: (filePath: string, options?: {
    maxRows?: number;
    sheetName?: string;
  }) => Promise<{
    columns: string[];
    preview: any[];
    totalRows: number;
  }>;

  // Import operations
  importFile: (filePath: string, options?: {
    tableName?: string;
    sheetName?: string;
    hasHeaders?: boolean;
    mode?: 'merge' | 'replace' | 'append';
    columnMapping?: Record<string, string>;
    validateData?: boolean;
  }) => Promise<{
    success: boolean;
    data?: {
      imported: number;
      updated: number;
      failed: number;
      errors: string[];
    };
    recordCount: number;
    message?: string;
    error?: string;
  }>;

  // Export operations
  exportData: (tableName: string, filePath: string, format: 'csv' | 'xlsx') => Promise<{
    success: boolean;
    recordCount: number;
  }>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
    databaseAPI: DatabaseAPI;
    fileImportAPI: FileImportAPI;
  }
}