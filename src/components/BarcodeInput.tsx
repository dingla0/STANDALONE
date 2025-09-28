import React, { useState, useRef, useEffect } from 'react';
import BarcodeProcessor from '../services/BarcodeProcessor';

interface BarcodeInputProps {
  onAction: (result: any) => void;
  processor: BarcodeProcessor;
}

const BarcodeInput: React.FC<BarcodeInputProps> = ({ onAction, processor }) => {
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!input.trim() || isProcessing) return;

    setIsProcessing(true);

    try {
      console.log('🎯 Processing barcode:', input);
      const result = await processor.processBarcode(input.trim());

      setLastResult(result);
      onAction(result);

      // Clear input after processing
      setInput('');

    } catch (error) {
      console.error('❌ Barcode processing error:', error);
      setLastResult({
        action: 'error',
        entity: null,
        message: `Processing error: ${error.message}`
      });
    } finally {
      setIsProcessing(false);
      // Refocus input for next scan
      inputRef.current?.focus();
    }
  };

  const getStatusColor = (action: string) => {
    switch (action) {
      case 'checkout': return 'text-green-600';
      case 'return': return 'text-blue-600';
      case 'conflict': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (action: string) => {
    switch (action) {
      case 'checkout': return '✅';
      case 'return': return '🔄';
      case 'conflict': return '⚠️';
      case 'error': return '❌';
      default: return '🔍';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Barcode Scanner</h3>
        <p className="text-sm text-gray-600">
          Scan or enter Radio ID (R###) or Person ID (###)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={handleInputChange}
            disabled={isProcessing}
            placeholder="Scan barcode or type ID..."
            className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
            autoComplete="off"
          />
        </div>

        <button
          type="submit"
          disabled={!input.trim() || isProcessing}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {isProcessing ? 'Processing...' : 'Process'}
        </button>
      </form>

      {/* Last Result Display */}
      {lastResult && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <div className={`flex items-center space-x-2 ${getStatusColor(lastResult.action)}`}>
            <span className="text-lg">{getStatusIcon(lastResult.action)}</span>
            <span className="font-medium">
              {lastResult.action.charAt(0).toUpperCase() + lastResult.action.slice(1)}
            </span>
          </div>
          <p className="text-sm text-gray-700 mt-1">{lastResult.message}</p>

          {lastResult.entity && (
            <div className="mt-2 text-xs text-gray-600">
              <span className="font-medium">Entity:</span> {lastResult.entity.name || lastResult.entity.model || lastResult.entity.id}
            </div>
          )}

          {lastResult.requiresConfirmation && (
            <div className="mt-3 flex space-x-2">
              <button
                onClick={() => {/* Handle auto-return */}}
                className="px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700"
              >
                Auto Return
              </button>
              <button
                onClick={() => setLastResult(null)}
                className="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {/* Input Pattern Help */}
      <div className="mt-4 text-xs text-gray-500">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="font-medium">Radio IDs:</span> R001, R123, etc.
          </div>
          <div>
            <span className="font-medium">Person IDs:</span> 001, 123, etc.
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarcodeInput;