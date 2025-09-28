import React, { useState, useEffect } from 'react';
import DatabaseStatus from './components/DatabaseStatus';
import ImportDialog from './components/ImportDialog';
import CheckoutPage from './pages/CheckoutPage';

function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'checkout'>('home');
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [isElectron, setIsElectron] = useState(false);

  useEffect(() => {
    // Check if running in Electron
    setIsElectron(window.electronAPI?.isElectron || false);

    // Set up menu event listeners
    if (window.electronAPI) {
      window.electronAPI.onMenuImportCSV(() => {
        setShowImportDialog(true);
      });

      window.electronAPI.onMenuExportData(() => {
        handleExportData();
      });
    }

    return () => {
      if (window.electronAPI) {
        window.electronAPI.removeAllListeners('menu-import-csv');
        window.electronAPI.removeAllListeners('menu-export-data');
      }
    };
  }, []);

  const handleImportComplete = (result: any) => {
    setImportResult(result);
    // Show success message
    if (result.success) {
      window.electronAPI?.showMessageBox({
        type: 'info',
        title: 'Import Complete',
        message: `Successfully imported ${result.recordCount} records`,
        detail: result.data ?
          `Imported: ${result.data.imported}, Updated: ${result.data.updated}, Failed: ${result.data.failed}` :
          result.message
      });
    }
  };

  const handleExportData = async () => {
    try {
      const result = await window.electronAPI?.showSaveDialog({
        title: 'Export Data',
        defaultPath: 'radio-control-export.xlsx',
        filters: [
          { name: 'Excel Files', extensions: ['xlsx'] },
          { name: 'CSV Files', extensions: ['csv'] }
        ]
      });

      if (result && !result.canceled && result.filePath) {
        const format = result.filePath.endsWith('.csv') ? 'csv' : 'xlsx';
        await window.fileImportAPI?.exportData('persons', result.filePath, format);

        window.electronAPI?.showMessageBox({
          type: 'info',
          title: 'Export Complete',
          message: 'Data exported successfully!'
        });
      }
    } catch (error) {
      window.electronAPI?.showMessageBox({
        type: 'error',
        title: 'Export Failed',
        message: error instanceof Error ? error.message : 'Failed to export data'
      });
    }
  };

  // Render checkout page directly if selected
  if (currentPage === 'checkout') {
    return (
      <div className="App min-h-screen bg-gray-50">
        <header className="bg-blue-600 text-white p-4 shadow-lg">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold">Radio Control Desktop</h1>
              <p className="text-blue-100">Barcode Scanner & Radio Management</p>
            </div>
            <button
              onClick={() => setCurrentPage('home')}
              className="bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-lg flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              Home
            </button>
          </div>
        </header>
        <CheckoutPage />
      </div>
    );
  }

  return (
    <div className="App min-h-screen bg-gray-50">
      <header className="bg-blue-600 text-white p-4 shadow-lg">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold">Radio Control Desktop</h1>
          <p className="text-blue-100">Standalone Desktop Application</p>
        </div>
      </header>

      <main className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* System Status */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">System Status</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-medium text-green-800">Electron Environment</h3>
                <p className="text-green-600">✓ Desktop application ready</p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-medium text-green-800">Database</h3>
                <p className="text-green-600">✓ SQLite database initialized</p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-medium text-green-800">File Import</h3>
                <p className="text-green-600">✓ Excel/CSV import ready</p>
              </div>
            </div>
          </div>

          {/* Database Status */}
          <DatabaseStatus onImportClick={() => setShowImportDialog(true)} />

          {/* Import Result */}
          {importResult && importResult.success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-medium text-green-800 mb-2">Last Import Results</h3>
              <div className="text-sm text-green-700">
                <p>Records imported: {importResult.data.imported}</p>
                <p>Records updated: {importResult.data.updated}</p>
                <p>Records failed: {importResult.data.failed}</p>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <button
                onClick={() => setShowImportDialog(true)}
                className="bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
                Import Data
              </button>
              <button
                onClick={() => setCurrentPage('checkout')}
                className="bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                </svg>
                Barcode Scanner
              </button>
              <button
                onClick={() => setCurrentPage('checkout')}
                className="bg-orange-600 text-white px-4 py-3 rounded-lg hover:bg-orange-700 transition-colors flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                Radio Management
              </button>
              <button className="bg-purple-600 text-white px-4 py-3 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                View Dashboard
              </button>
            </div>
          </div>

          {/* Getting Started */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-blue-800 mb-4">Getting Started</h2>
            <div className="space-y-3 text-blue-700">
              <div className="flex items-start">
                <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium mr-3 mt-0.5">1</span>
                <div>
                  <p className="font-medium">Import your data</p>
                  <p className="text-sm text-blue-600">Click "Import Data" to upload your Excel or CSV files with person and radio information.</p>
                </div>
              </div>
              <div className="flex items-start">
                <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium mr-3 mt-0.5">2</span>
                <div>
                  <p className="font-medium">Start checking out radios</p>
                  <p className="text-sm text-blue-600">Use barcode scanning or manual entry to assign radios to people.</p>
                </div>
              </div>
              <div className="flex items-start">
                <span className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium mr-3 mt-0.5">3</span>
                <div>
                  <p className="font-medium">Monitor the dashboard</p>
                  <p className="text-sm text-blue-600">Track all active assignments and generate reports.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Import Dialog */}
      <ImportDialog
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onImportComplete={handleImportComplete}
      />
    </div>
  );
}

export default App;