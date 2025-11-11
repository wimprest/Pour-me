import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Download, Upload, Trash2, User, Database } from 'lucide-react';
import { api } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function Settings() {
  const { currentUser, setCurrentUser } = useUserStore();
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<string>('');

  const importMutation = useMutation({
    mutationFn: api.importFromCocktailDB,
    onSuccess: (data) => {
      setImportProgress(
        `Import completed! Imported: ${data.imported}, Skipped: ${data.skipped}`
      );
      setImporting(false);
    },
    onError: () => {
      setImportProgress('Import failed. Please try again.');
      setImporting(false);
    },
  });

  const handleImport = () => {
    if (confirm('This will import all recipes from TheCocktailDB. This may take a few minutes. Continue?')) {
      setImporting(true);
      setImportProgress('Importing recipes from TheCocktailDB...');
      importMutation.mutate();
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
        <p className="text-gray-600">Manage your app preferences and data</p>
      </div>

      {/* User Section */}
      <div className="card p-6">
        <div className="flex items-center space-x-3 mb-4">
          <User className="text-primary-600" />
          <h3 className="text-lg font-bold text-gray-800">User Profile</h3>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Username
            </label>
            <input
              type="text"
              value={currentUser?.username || ''}
              readOnly
              className="input bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={currentUser?.email || ''}
              readOnly
              className="input bg-gray-50"
            />
          </div>
        </div>
      </div>

      {/* Database Section */}
      <div className="card p-6">
        <div className="flex items-center space-x-3 mb-4">
          <Database className="text-primary-600" />
          <h3 className="text-lg font-bold text-gray-800">Database</h3>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-800 mb-2">
              Import from TheCocktailDB
            </h4>
            <p className="text-sm text-gray-600 mb-3">
              Import hundreds of cocktail recipes from TheCocktailDB into your local
              database. This only needs to be done once.
            </p>
            <button
              onClick={handleImport}
              disabled={importing}
              className="btn btn-primary flex items-center space-x-2"
            >
              <Download size={20} />
              <span>{importing ? 'Importing...' : 'Import Recipes'}</span>
            </button>
            {importProgress && (
              <p className="text-sm text-gray-600 mt-2">{importProgress}</p>
            )}
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium text-gray-800 mb-2">Export Data</h4>
            <p className="text-sm text-gray-600 mb-3">
              Export your inventory, favorites, and custom recipes as a backup.
            </p>
            <button
              className="btn btn-secondary flex items-center space-x-2"
              onClick={() => alert('Export feature coming soon!')}
            >
              <Upload size={20} />
              <span>Export My Data</span>
            </button>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium text-red-600 mb-2">Danger Zone</h4>
            <p className="text-sm text-gray-600 mb-3">
              Clear all your personal data. This cannot be undone.
            </p>
            <button
              className="btn bg-red-600 text-white hover:bg-red-700 flex items-center space-x-2"
              onClick={() => {
                if (
                  confirm(
                    'Are you sure? This will delete your inventory, favorites, and custom recipes.'
                  )
                ) {
                  alert('Clear data feature coming soon!');
                }
              }}
            >
              <Trash2 size={20} />
              <span>Clear My Data</span>
            </button>
          </div>
        </div>
      </div>

      {/* About Section */}
      <div className="card p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-3">About Pour Me</h3>
        <p className="text-gray-600 mb-2">
          Version 1.0.0
        </p>
        <p className="text-sm text-gray-500">
          Pour Me is your personal cocktail companion. Manage your bar inventory,
          discover new recipes, and never wonder what to make again.
        </p>
        <p className="text-sm text-gray-500 mt-3">
          Powered by{' '}
          <a
            href="https://www.thecocktaildb.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-600 hover:underline"
          >
            TheCocktailDB
          </a>
        </p>
      </div>
    </div>
  );
}
