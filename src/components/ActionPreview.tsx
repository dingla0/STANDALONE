import React from 'react';
import BarcodeProcessor from '../services/BarcodeProcessor';

interface ActionPreviewProps {
  processor: BarcodeProcessor;
  onCommit: () => void;
  onClear: () => void;
}

const ActionPreview: React.FC<ActionPreviewProps> = ({ processor, onCommit, onClear }) => {
  const pendingActions = processor.getPendingActions();

  if (pendingActions.length === 0) {
    return (
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Action Preview</h3>
        <p className="text-sm text-gray-600">No pending actions</p>
      </div>
    );
  }

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'checkout': return '📤';
      case 'return': return '📥';
      case 'conflict': return '⚠️';
      default: return '❓';
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'checkout': return 'text-green-700 bg-green-50';
      case 'return': return 'text-blue-700 bg-blue-50';
      case 'conflict': return 'text-yellow-700 bg-yellow-50';
      default: return 'text-gray-700 bg-gray-50';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Action Preview ({pendingActions.length})
        </h3>
        <div className="flex space-x-2">
          <button
            onClick={onClear}
            className="px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Clear All
          </button>
          <button
            onClick={onCommit}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium"
          >
            Commit Batch
          </button>
        </div>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {pendingActions.map((action, index) => (
          <div
            key={index}
            className={`p-3 rounded-lg border ${getActionColor(action.action)}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-lg">{getActionIcon(action.action)}</span>
                <div>
                  <span className="font-medium">
                    {action.action.charAt(0).toUpperCase() + action.action.slice(1)}
                  </span>
                  {action.entity && (
                    <span className="ml-2 text-sm">
                      {action.entity.id} - {action.entity.name || action.entity.model}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => {/* Remove from batch */}}
                className="text-red-600 hover:text-red-800 text-sm"
              >
                Remove
              </button>
            </div>
            <p className="text-sm mt-1">{action.message}</p>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center text-sm">
          <div>
            <span className="block text-2xl font-bold text-green-600">
              {pendingActions.filter(a => a.action === 'checkout').length}
            </span>
            <span className="text-gray-600">Checkouts</span>
          </div>
          <div>
            <span className="block text-2xl font-bold text-blue-600">
              {pendingActions.filter(a => a.action === 'return').length}
            </span>
            <span className="text-gray-600">Returns</span>
          </div>
          <div>
            <span className="block text-2xl font-bold text-yellow-600">
              {pendingActions.filter(a => a.action === 'conflict').length}
            </span>
            <span className="text-gray-600">Conflicts</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActionPreview;