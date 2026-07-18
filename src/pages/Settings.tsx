import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Trash2, User, Database, Users, KeyRound } from 'lucide-react';
import { api } from '../lib/api';
import { useUserStore } from '../store/userStore';

export default function Settings() {
  const { currentUser } = useUserStore();
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<string>('');

  const importMutation = useMutation({
    mutationFn: api.importFromCocktailDB,
    onSuccess: (data) => {
      setImportProgress(
        `Import completed! Imported: ${data.imported}, Skipped: ${data.skipped}, Tagged: ${data.tagged}`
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
        <p className="text-gray-600">Manage your account and app data</p>
      </div>

      {/* User Section */}
      <div className="card p-6">
        <div className="flex items-center space-x-3 mb-4">
          <User className="text-primary-600" />
          <h3 className="text-lg font-bold text-gray-800">Your Account</h3>
        </div>
        <p className="text-gray-700">
          Signed in as <strong>{currentUser?.username}</strong>
          {currentUser?.isAdmin && (
            <span className="ml-2 px-2 py-0.5 text-xs bg-primary-100 text-primary-700 rounded">
              admin
            </span>
          )}
        </p>
      </div>

      {/* Change Password */}
      <ChangePasswordCard />

      {/* Account management (admin only) */}
      {currentUser?.isAdmin && <AccountsCard currentUserId={currentUser.id} />}

      {/* Database Section (admin only) */}
      {currentUser?.isAdmin && (
        <div className="card p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Database className="text-primary-600" />
            <h3 className="text-lg font-bold text-gray-800">Recipe Database</h3>
          </div>

          <div>
            <h4 className="font-medium text-gray-800 mb-2">
              Import from TheCocktailDB
            </h4>
            <p className="text-sm text-gray-600 mb-3">
              <strong>One-time import:</strong> Download 600+ cocktail recipes AND their images from TheCocktailDB
              and store them locally (~50-100MB). After import, everything is served from this server's own
              database, and every recipe is automatically tagged with moods and flavor profiles.
            </p>
            <button
              onClick={handleImport}
              disabled={importing}
              className="btn btn-primary flex items-center space-x-2"
            >
              <Download size={20} />
              <span>{importing ? 'Importing...' : 'Import Recipes Once'}</span>
            </button>
            {importProgress && (
              <p className="text-sm text-gray-600 mt-2">{importProgress}</p>
            )}
            <p className="text-xs text-gray-500 mt-2 italic">
              💡 Tip: This operation may take 3-5 minutes. Only run it once per installation.
            </p>
          </div>
        </div>
      )}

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

function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: api.changePassword,
    onSuccess: () => {
      setMessage('Password updated!');
      setError('');
      setCurrentPassword('');
      setNewPassword('');
    },
    onError: (err: any) => {
      setError(err?.response?.data?.error || 'Failed to update password');
      setMessage('');
    },
  });

  return (
    <div className="card p-6">
      <div className="flex items-center space-x-3 mb-4">
        <KeyRound className="text-primary-600" />
        <h3 className="text-lg font-bold text-gray-800">Change Password</h3>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({ currentPassword, newPassword });
        }}
        className="space-y-3"
      >
        <input
          type="password"
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="input"
          autoComplete="current-password"
          required
        />
        <input
          type="password"
          placeholder="New password (min 8 characters)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="input"
          autoComplete="new-password"
          minLength={8}
          required
        />
        {message && <p className="text-sm text-green-600">{message}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={mutation.isPending} className="btn btn-primary">
          {mutation.isPending ? 'Saving...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}

function AccountsCard({ currentUserId }: { currentUserId: string }) {
  const queryClient = useQueryClient();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: api.getUsers,
  });

  const createMutation = useMutation({
    mutationFn: api.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setUsername('');
      setPassword('');
      setError('');
    },
    onError: (err: any) => {
      setError(err?.response?.data?.error || 'Failed to create account');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });

  return (
    <div className="card p-6">
      <div className="flex items-center space-x-3 mb-4">
        <Users className="text-primary-600" />
        <h3 className="text-lg font-bold text-gray-800">Friends & Accounts</h3>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        Create accounts for friends. Each person gets their own inventory, favorites,
        and custom recipes. Share the username and password with them — they can change
        the password after signing in.
      </p>

      {/* Existing accounts */}
      <ul className="divide-y divide-gray-100 mb-4">
        {users?.map((user: any) => (
          <li key={user.id} className="flex items-center justify-between py-2">
            <div>
              <span className="font-medium text-gray-800">{user.username}</span>
              {user.isAdmin && (
                <span className="ml-2 px-2 py-0.5 text-xs bg-primary-100 text-primary-700 rounded">
                  admin
                </span>
              )}
            </div>
            {user.id !== currentUserId && (
              <button
                onClick={() => {
                  if (confirm(`Delete ${user.username} and all their data?`)) {
                    deleteMutation.mutate(user.id);
                  }
                }}
                className="text-red-500 hover:text-red-700 p-1"
                title="Delete account"
              >
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {/* Create account */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({ username, password });
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="input flex-1"
          required
        />
        <input
          type="text"
          placeholder="Temporary password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input flex-1"
          minLength={8}
          required
        />
        <button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
          {createMutation.isPending ? 'Adding...' : 'Add Friend'}
        </button>
      </form>
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}
