import React, { useState, useEffect } from 'react';

interface DatabaseStatusProps {
  onImportClick: () => void;
}

interface TableStats {
  persons: number;
  radios: number;
  assignments: number;
}

const DatabaseStatus: React.FC<DatabaseStatusProps> = ({ onImportClick }) => {
  const [stats, setStats] = useState<TableStats>({ persons: 0, radios: 0, assignments: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [personsCount, radiosCount, assignmentsCount] = await Promise.all([
        window.databaseAPI.getRowCount('persons'),
        window.databaseAPI.getRowCount('radios'),
        window.databaseAPI.getRowCount('radio_assignments')
      ]);

      setStats({
        persons: personsCount,
        radios: radiosCount,
        assignments: assignmentsCount
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load database stats');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    loadStats();
  };

  const isInitialized = stats.persons > 0 || stats.radios > 0;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900">Database Status</h2>
        <button
          onClick={handleRefresh}
          className="text-gray-500 hover:text-gray-700 transition-colors"
          title="Refresh"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading database stats...</span>
        </div>
      ) : (
        <>
          {!isInitialized ? (
            <div className="text-center py-8">
              <div className="mb-4">
                <svg className="w-16 h-16 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Database Not Initialized</h3>
              <p className="text-gray-600 mb-6">
                Import your Excel or CSV files to initialize the database with persons and radio data.
              </p>
              <button
                onClick={onImportClick}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Import Data to Get Started
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{stats.persons}</div>
                  <div className="text-sm text-blue-800">Persons</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{stats.radios}</div>
                  <div className="text-sm text-green-800">Radios</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">{stats.assignments}</div>
                  <div className="text-sm text-purple-800">Assignments</div>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <div className="flex items-center text-sm text-gray-600">
                  <svg className="w-4 h-4 mr-2 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Database initialized and ready
                </div>
                <button
                  onClick={onImportClick}
                  className="px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  Import More Data
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default DatabaseStatus;