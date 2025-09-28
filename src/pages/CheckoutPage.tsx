import React, { useState, useEffect } from 'react';
import BarcodeInput from '../components/BarcodeInput';
import ActionPreview from '../components/ActionPreview';
import BarcodeProcessor from '../services/BarcodeProcessor';

const CheckoutPage: React.FC = () => {
  const [processor] = useState(() => new BarcodeProcessor());
  const [logs, setLogs] = useState<string[]>([]);
  const [isCommitting, setIsCommitting] = useState(false);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 49)]); // Keep last 50 logs
  };

  const handleAction = (result: any) => {
    addLog(`Action: ${result.action} - ${result.message}`);

    if (result.action === 'checkout' || result.action === 'return') {
      processor.addToBatch(result);
      addLog(`Added to batch: ${result.entity?.id}`);
    }
  };

  const handleCommit = async () => {
    setIsCommitting(true);
    addLog('Committing batch actions...');

    try {
      const result = await processor.commitBatch();

      if (result.success) {
        addLog(`✅ Successfully committed ${result.results.length} actions`);
      } else {
        addLog(`❌ Commit completed with ${result.errors.length} errors`);
        result.errors.forEach(error => addLog(`Error: ${error}`));
      }
    } catch (error) {
      addLog(`❌ Commit failed: ${error.message}`);
    } finally {
      setIsCommitting(false);
    }
  };

  const handleClear = () => {
    processor.clearBatch();
    addLog('🗑️ Cleared all pending actions');
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const clearCache = () => {
    processor.clearCache();
    addLog('🔄 Cache cleared');
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Radio Checkout System</h1>
          <p className="text-gray-600 mt-2">
            Scan barcodes or enter IDs to check out/return radios and manage assignments
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Input and Preview */}
          <div className="space-y-6">
            <BarcodeInput
              onAction={handleAction}
              processor={processor}
            />

            <ActionPreview
              processor={processor}
              onCommit={handleCommit}
              onClear={handleClear}
            />
          </div>

          {/* Right Column - Logs and Controls */}
          <div className="space-y-6">
            {/* System Controls */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">System Controls</h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={clearCache}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  🔄 Clear Cache
                </button>
                <button
                  onClick={clearLogs}
                  className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                >
                  🗑️ Clear Logs
                </button>
              </div>
            </div>

            {/* Activity Log */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Activity Log</h3>
                <span className="text-sm text-gray-500">{logs.length} entries</span>
              </div>

              <div className="bg-gray-900 text-green-400 rounded p-4 h-96 overflow-y-auto font-mono text-sm">
                {logs.length === 0 ? (
                  <div className="text-gray-500">No activity yet...</div>
                ) : (
                  logs.map((log, index) => (
                    <div key={index} className="mb-1">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h3>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <span className="block text-3xl font-bold text-blue-600">
                    {processor.getPendingActions().length}
                  </span>
                  <span className="text-gray-600 text-sm">Pending Actions</span>
                </div>
                <div>
                  <span className="block text-3xl font-bold text-gray-600">
                    {logs.length}
                  </span>
                  <span className="text-gray-600 text-sm">Log Entries</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Help Panel */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 mb-2">📱 How to Use</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800">
            <div>
              <strong>ID Formats:</strong>
              <ul className="list-disc list-inside mt-1">
                <li>Radio IDs: R001, R123, etc.</li>
                <li>Person IDs: 001, 123, etc.</li>
              </ul>
            </div>
            <div>
              <strong>Workflow:</strong>
              <ul className="list-disc list-inside mt-1">
                <li>Scan/enter ID → Auto-detect type</li>
                <li>System validates against database</li>
                <li>Actions added to batch for review</li>
                <li>Commit batch when ready</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;