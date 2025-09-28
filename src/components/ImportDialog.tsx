import React, { useState } from 'react';
import { FileImportAPI } from '../types/electron';

interface ImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (result: any) => void;
}

interface FileInfo {
  filename: string;
  extension: string;
  size: number;
  supported: boolean;
  sheets?: string[];
  defaultSheet?: string;
}

interface PreviewData {
  columns: string[];
  preview: any[];
  totalRows: number;
}

const ImportDialog: React.FC<ImportDialogProps> = ({ isOpen, onClose, onImportComplete }) => {
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [tableName, setTableName] = useState<string>('persons');
  const [importMode, setImportMode] = useState<'merge' | 'replace' | 'append'>('merge');
  const [hasHeaders, setHasHeaders] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await window.fileImportAPI.selectImportFile();

      if (result.canceled || !result.filePaths.length) {
        return;
      }

      const filePath = result.filePaths[0];
      setSelectedFile(filePath);

      // Get file info
      const info = await window.fileImportAPI.getFileInfo(filePath);
      setFileInfo(info);

      // Auto-detect table based on filename
      const filename = info.filename.toLowerCase();
      console.log('🔍 Auto-detecting table for filename:', filename);
      if (filename.includes('person') || filename.includes('people')) {
        console.log('✅ Setting table to persons');
        setTableName('persons');
      } else if (filename.includes('radio')) {
        console.log('✅ Setting table to radios');
        setTableName('radios');
      } else {
        console.log('⚠️ No table auto-detection match, keeping default');
      }

      if (info.sheets && info.sheets.length > 0) {
        setSelectedSheet(info.defaultSheet || info.sheets[0]);
      }

      // Generate preview
      await generatePreview(filePath, info.defaultSheet);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load file');
    } finally {
      setIsLoading(false);
    }
  };

  const generatePreview = async (filePath: string, sheetName?: string) => {
    try {
      const preview = await window.fileImportAPI.previewFile(filePath, {
        maxRows: 5,
        sheetName: sheetName
      });
      setPreviewData(preview);
    } catch (err) {
      console.error('Preview error:', err);
      setError('Failed to generate file preview');
    }
  };

  const handleSheetChange = async (newSheet: string) => {
    setSelectedSheet(newSheet);
    if (selectedFile) {
      await generatePreview(selectedFile, newSheet);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) return;

    try {
      setIsLoading(true);
      setError(null);

      const options = {
        tableName,
        sheetName: selectedSheet || undefined,
        hasHeaders,
        mode: importMode,
        validateData: true
      };

      const result = await window.fileImportAPI.importFile(selectedFile, options);

      if (result.success) {
        onImportComplete(result);
        onClose();
      } else {
        setError(result.error || 'Import failed');
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setIsLoading(false);
    }
  };

  const resetDialog = () => {
    setSelectedFile(null);
    setFileInfo(null);
    setPreviewData(null);
    setSelectedSheet('');
    setError(null);
    setTableName('persons');
    setImportMode('merge');
    setHasHeaders(true);
  };

  const handleClose = () => {
    resetDialog();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Import Data</h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {/* File Selection */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">1. Select File</h3>
            <div className="flex items-center space-x-4">
              <button
                onClick={handleFileSelect}
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'Loading...' : 'Choose File'}
              </button>
              {fileInfo && (
                <div className="text-sm text-gray-600">
                  <span className="font-medium">{fileInfo.filename}</span>
                  <span className="ml-2">({(fileInfo.size / 1024).toFixed(1)} KB)</span>
                  {!fileInfo.supported && (
                    <span className="ml-2 text-red-600 font-medium">Unsupported format</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sheet Selection (for Excel files) */}
          {fileInfo?.sheets && fileInfo.sheets.length > 1 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">2. Select Sheet</h3>
              <select
                value={selectedSheet}
                onChange={(e) => handleSheetChange(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {fileInfo.sheets.map((sheet) => (
                  <option key={sheet} value={sheet}>
                    {sheet}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Import Options */}
          {previewData && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">3. Import Options</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Target Table
                  </label>
                  <select
                    value={tableName}
                    onChange={(e) => setTableName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="persons">Persons</option>
                    <option value="radios">Radios</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Import Mode
                  </label>
                  <select
                    value={importMode}
                    onChange={(e) => setImportMode(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="merge">Merge (Update existing)</option>
                    <option value="append">Append (Add new only)</option>
                    <option value="replace">Replace (Clear and import)</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={hasHeaders}
                    onChange={(e) => setHasHeaders(e.target.checked)}
                    className="mr-2 rounded"
                  />
                  <span className="text-sm text-gray-700">First row contains headers</span>
                </label>
              </div>
            </div>
          )}

          {/* Preview */}
          {previewData && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">4. Data Preview</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-3">
                  {previewData.totalRows} total rows • Showing first 5 rows
                </p>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-100">
                        {previewData.columns.map((column, index) => (
                          <th key={index} className="px-3 py-2 text-left font-medium text-gray-700">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.preview.map((row, rowIndex) => (
                        <tr key={rowIndex} className="border-t">
                          {previewData.columns.map((column, colIndex) => (
                            <td key={colIndex} className="px-3 py-2 text-gray-600">
                              {String(row[column] || '').substring(0, 50)}
                              {String(row[column] || '').length > 50 && '...'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-4">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={!selectedFile || !fileInfo?.supported || isLoading}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Importing...' : 'Import Data'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportDialog;