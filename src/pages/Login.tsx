import { useState } from 'react';
import { useUserStore } from '../store/userStore';

/**
 * Shown whenever there is no active session. Doubles as the first-run
 * "create your admin account" screen when the database has no users yet.
 */
export default function Login() {
  const { needsSetup, login, setupAdmin } = useUserStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (needsSetup) {
        await setupAdmin(username, password);
      } else {
        await login(username, password);
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 p-4">
      <div className="card max-w-md w-full p-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-primary-900 mb-2">🍸 Pour Me</h1>
          <p className="text-gray-600">
            {needsSetup
              ? 'Welcome! Create the admin account to get started.'
              : 'Sign in to your bar'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              autoComplete={needsSetup ? 'new-password' : 'current-password'}
              required
              minLength={needsSetup ? 8 : undefined}
            />
            {needsSetup && (
              <p className="text-xs text-gray-500 mt-1">At least 8 characters.</p>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={submitting} className="btn btn-primary w-full">
            {submitting
              ? 'One moment...'
              : needsSetup
                ? 'Create Admin Account'
                : 'Sign In'}
          </button>
        </form>

        {!needsSetup && (
          <p className="text-xs text-gray-500 text-center mt-6">
            No account? Ask whoever runs this site to create one for you.
          </p>
        )}
      </div>
    </div>
  );
}
